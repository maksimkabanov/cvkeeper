import type { PrintChoice } from "../../resumes/model/print-choice";
import type { JsonResume } from "./types";

/** The unsaved changes of one profile. */
export type Draft = {
  /** Whose they are: another account may sign in in this tab. */
  accountId: string;
  profileId: string;
  /** Version of the profile they were made to (its `updatedAt`). */
  updatedAt: string;
  title: string;
  project: string;
  /** Left out of drafts of the previous release. */
  employeeId?: string | null;
  content: JsonResume;
  /** Left out when the profile has no look. */
  look?: PrintChoice;
};

const KEY = "cvkeeper.draft";

/**
 * Keeps the changes in the browser tab, in place of the earlier ones: they
 * outlive a reload or a tab the phone has put away, and go with the tab, so
 * nothing stays on a shared computer.
 */
export function keepDraft(draft: Draft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // No storage or no room: better no draft than an older one
    dropDraft();
  }
}

export function dropDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Without a storage there is no draft
  }
}

export function keptDraft(accountId: string, profileId: string): Draft | undefined {
  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Draft | null;
    return draft?.accountId === accountId && draft.profileId === profileId ? draft : undefined;
  } catch {
    return undefined;
  }
}
