import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { getAt } from "../model/document";
import { pathKey, type JsonResume, type Path } from "../model/types";
import type { ResumeIssue } from "../model/validate";
import { useUndoRemoval, type Removal, type Update } from "./use-undo-removal";

type ResumeFormValue = {
  content: JsonResume;
  change: (path: Path, value: unknown) => void;
  /** Changes the whole document at once, e.g. a work entry with its projects. */
  update: Update;
  /** The document now, for handlers that ran after a change not rendered for them. */
  latest: () => JsonResume;
  /** Offers to bring back an entry just removed. */
  offerUndo: (removal: Removal) => void;
  /** Changes the document when an entry is brought back. */
  restore: RefObject<Update>;
  /** Issues keyed by path, e.g. `work[2].name`. */
  issues: ReadonlyMap<string, ResumeIssue>;
  /** Counts a JSON editor with text not put into the document yet; returns how to take it back. */
  trackJsonDraft: () => () => void;
  /** An entry added from outside of its list. */
  added?: Path;
  /** Called when its card is open and in sight. */
  onIntroduced: () => void;
};

const ResumeFormContext = createContext<ResumeFormValue | null>(null);

export function ResumeFormProvider({
  content,
  change,
  update,
  issues,
  trackJsonDraft,
  added,
  onIntroduced,
  replaced,
  children,
}: {
  content: JsonResume;
  change: (path: Path, value: unknown) => void;
  update: (edit: (content: JsonResume) => JsonResume) => void;
  issues: readonly ResumeIssue[];
  trackJsonDraft: () => () => void;
  added?: Path;
  onIntroduced: () => void;
  /** Changes when the document is replaced as a whole. */
  replaced: unknown;
  children: ReactNode;
}) {
  const shown = useRef(content);
  const restore = useRef(update);
  useLayoutEffect(() => {
    shown.current = content;
  });
  const latest = useCallback(() => shown.current, []);
  const offerUndo = useUndoRemoval(content, replaced, restore);

  const value = useMemo(
    () => ({
      content,
      change,
      update,
      latest,
      offerUndo,
      restore,
      issues: new Map(issues.map((issue) => [issue.path, issue])),
      trackJsonDraft,
      added,
      onIntroduced,
    }),
    [content, change, update, latest, offerUndo, issues, trackJsonDraft, added, onIntroduced],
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
  const { content, update, latest, offerUndo } = useResumeForm();
  return { content, update, latest, offerUndo };
}

/** Brings removed entries back with `change` while mounted, in place of a plain change of the document. */
export function useRestoreThrough(change: Update) {
  const { restore } = useResumeForm();
  useEffect(() => {
    const former = restore.current;
    restore.current = change;
    return () => {
      restore.current = former;
    };
  });
}

/** The entry just added from outside of its list, until its card is shown. */
export function useAdded() {
  const { added, onIntroduced } = useResumeForm();
  return {
    added,
    isAdded: (path: Path) => added !== undefined && pathKey(added) === pathKey(path),
    introduce: onIntroduced,
  };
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
