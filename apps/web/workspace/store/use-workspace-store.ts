import { create } from "zustand";
import { DefaultService } from "@/lib/api/generated";
import type { ApiUser } from "@/lib/api/generated";
import "@/lib/api/configure-client";

export interface ResumeProfile {
  id: string;
  name: string;
  updatedAt: string;
  basics: any;
}

export interface DesignTemplate {
  id: string;
  name: string;
  thumbnail?: string;
}

export interface PrintJob {
  id: string;
  profileId: string;
  templateId: string;
  status: "pending" | "processing" | "completed" | "failed";
}

interface WorkspaceState {
  isAuthenticated: boolean;
  authChecked: boolean;
  user: ApiUser | null;
  setAuthenticated: (value: boolean) => void;
  setAuthChecked: (value: boolean) => void;
  setUser: (user: ApiUser | null) => void;
  logout: () => Promise<void>;

  currentProfile: ResumeProfile | null;
  currentTemplate: DesignTemplate | null;

  profiles: ResumeProfile[];
  templates: DesignTemplate[];

  printQueue: PrintJob[];

  setCurrentProfile: (profile: ResumeProfile | null) => void;
  setCurrentTemplate: (template: DesignTemplate | null) => void;
  setProfiles: (profiles: ResumeProfile[]) => void;
  setTemplates: (templates: DesignTemplate[]) => void;

  addToPrintQueue: (profileId: string, templateId: string) => string;
  updateJobStatus: (jobId: string, status: PrintJob["status"]) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  isAuthenticated: false,
  authChecked: false,
  user: null,
  currentProfile: null,
  currentTemplate: null,
  profiles: [],
  templates: [],
  printQueue: [],

  setAuthenticated: (value) => set({ isAuthenticated: value }),
  setAuthChecked: (value) => set({ authChecked: value }),
  setUser: (user) => set({ user }),
  logout: async () => {
    try {
      await DefaultService.postApiAuthLogout({});
    } catch {
      // Clear local state even if the API call fails.
    }

    set({ isAuthenticated: false, user: null });
  },

  setCurrentProfile: (profile) => set({ currentProfile: profile }),
  setCurrentTemplate: (template) => set({ currentTemplate: template }),

  setProfiles: (profiles) => set({ profiles }),
  setTemplates: (templates) => set({ templates }),

  addToPrintQueue: (profileId, templateId) => {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    set((state) => ({
      printQueue: [
        ...state.printQueue,
        { id: jobId, profileId, templateId, status: "pending" },
      ],
    }));

    return jobId;
  },

  updateJobStatus: (jobId, status) =>
    set((state) => ({
      printQueue: state.printQueue.map((job) =>
        job.id === jobId ? { ...job, status } : job,
      ),
    })),
}));
