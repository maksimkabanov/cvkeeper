import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getAt } from "../model/document";
import { pathKey, type JsonResume, type Path } from "../model/types";
import type { ResumeIssue } from "../model/validate";

type ResumeFormValue = {
  content: JsonResume;
  change: (path: Path, value: unknown) => void;
  /** Issues keyed by path, e.g. `work[2].name`. */
  issues: ReadonlyMap<string, ResumeIssue>;
};

const ResumeFormContext = createContext<ResumeFormValue | null>(null);

export function ResumeFormProvider({
  content,
  change,
  issues,
  children,
}: {
  content: JsonResume;
  change: (path: Path, value: unknown) => void;
  issues: readonly ResumeIssue[];
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({
      content,
      change,
      issues: new Map(issues.map((issue) => [issue.path, issue])),
    }),
    [content, change, issues],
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

/** Whether anything at or below `path` has an issue. */
export function useHasIssuesBelow(path: Path): boolean {
  const { issues } = useResumeForm();
  const key = pathKey(path);
  for (const issuePath of issues.keys()) {
    if (
      issuePath === key ||
      issuePath.startsWith(`${key}.`) ||
      issuePath.startsWith(`${key}[`)
    ) {
      return true;
    }
  }
  return false;
}
