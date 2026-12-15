import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { getAt } from "../model/document";
import { pathKey, type JsonResume, type Path } from "../model/types";
import type { ResumeIssue } from "../model/validate";

type ResumeFormValue = {
  content: JsonResume;
  change: (path: Path, value: unknown) => void;
  /** Changes the whole document at once, e.g. a work entry with its projects. */
  update: (edit: (content: JsonResume) => JsonResume) => void;
  /** Issues keyed by path, e.g. `work[2].name`. */
  issues: ReadonlyMap<string, ResumeIssue>;
  /** Counts a JSON editor with text not put into the document yet; returns how to take it back. */
  trackJsonDraft: () => () => void;
};

const ResumeFormContext = createContext<ResumeFormValue | null>(null);

export function ResumeFormProvider({
  content,
  change,
  update,
  issues,
  trackJsonDraft,
  children,
}: {
  content: JsonResume;
  change: (path: Path, value: unknown) => void;
  update: (edit: (content: JsonResume) => JsonResume) => void;
  issues: readonly ResumeIssue[];
  trackJsonDraft: () => () => void;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({
      content,
      change,
      update,
      issues: new Map(issues.map((issue) => [issue.path, issue])),
      trackJsonDraft,
    }),
    [content, change, update, issues, trackJsonDraft],
  );
  return (
    <ResumeFormContext.Provider value={value}>
      {children}
    </ResumeFormContext.Provider>
  );
}

function useResumeForm(): ResumeFormValue {
  const context = useContext(ResumeFormContext);
  if (!context) throw new Error("Use inside ResumeFormProvider");
  return context;
}

/** Value, setter and issue of one place in the resume. */
export function useResumeField<T>(path: Path) {
  const { content, change, issues } = useResumeForm();
  const key = pathKey(path);
  return {
    value: getAt(content, path) as T | undefined,
    set: (value: T | undefined) => change(path, value),
    issue: issues.get(key),
  };
}

/** The whole document and a way to change it in one step. */
export function useResumeDocument() {
  const { content, update } = useResumeForm();
  return { content, update };
}

/** Marks the document as having unfinished JSON edits while `dirty`. */
export function useJsonDraft(dirty: boolean) {
  const { trackJsonDraft } = useResumeForm();
  useEffect(() => (dirty ? trackJsonDraft() : undefined), [dirty, trackJsonDraft]);
}

/** Whether anything at or below any of `paths` has an issue. */
export function useHasIssuesBelow(...paths: Path[]): boolean {
  const { issues } = useResumeForm();
  const keys = paths.map(pathKey);
  for (const issuePath of issues.keys()) {
    for (const key of keys) {
      if (
        issuePath === key ||
        issuePath.startsWith(`${key}.`) ||
        issuePath.startsWith(`${key}[`)
      ) {
        return true;
      }
    }
  }
  return false;
}
