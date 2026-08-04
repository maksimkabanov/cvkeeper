"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { DefaultService, type ApiUser } from "@/lib/api/generated";
import "@/lib/api/configure-client";
import { LoginForm } from "@/components/auth/login-form";
import { getWorkspacePath } from "@/lib/utils";
import { useWorkspaceStore } from "@/workspace/store/use-workspace-store";
import { WorkspaceShell } from "@/workspace/components/workspace-shell";
import { DashboardPage } from "@/workspace/pages/dashboard";
import { ProfilesPage } from "@/workspace/pages/profiles";
import { TemplatesPage } from "@/workspace/pages/templates";
import { ResumesPage } from "@/workspace/pages/resumes";

export function WorkspaceApp() {
  const isAuthenticated = useWorkspaceStore((state) => state.isAuthenticated);
  const authChecked = useWorkspaceStore((state) => state.authChecked);
  const setAuthenticated = useWorkspaceStore((state) => state.setAuthenticated);
  const setUser = useWorkspaceStore((state) => state.setUser);
  const setAuthChecked = useWorkspaceStore((state) => state.setAuthChecked);

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const response = await DefaultService.getApiAuthMe();

        if (!cancelled) {
          if (response.authenticated && response.user) {
            setUser(response.user);
            setAuthenticated(true);
          } else {
            setUser(null);
            setAuthenticated(false);
          }
        }
      } catch {
        if (!cancelled) {
          setAuthenticated(false);
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
        }
      }
    }

    if (!isAuthenticated) {
      checkSession();
    }

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, setAuthenticated, setAuthChecked, setUser, authChecked]);

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <LoginForm
          onLoginSuccess={(user: ApiUser) => {
            setUser(user);
            setAuthenticated(true);
          }}
        />
      </div>
    );
  }

  return <AuthenticatedWorkspace />;
}

function AuthenticatedWorkspace() {
  const pathname = usePathname();
  const locale = useLocale();

  const prefix = getWorkspacePath(locale, "");
  let relativePath = pathname.substring(prefix.length) || "/";

  if (!relativePath.startsWith("/")) {
    relativePath = `/${relativePath}`;
  }

  return (
    <WorkspaceShell currentPath={relativePath}>
      {relativePath === "/profiles" ? (
        <ProfilesPage />
      ) : relativePath === "/templates" ? (
        <TemplatesPage />
      ) : relativePath === "/resumes" ? (
        <ResumesPage />
      ) : (
        <DashboardPage />
      )}
    </WorkspaceShell>
  );
}
