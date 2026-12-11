import { normalizeDate } from "./dates";
import { getAt, setAt } from "./document";
import { parsePath, type JsonResume } from "./types";
import { isHttpUrl, validateResume, type IssueCode, type ResumeIssue } from "./validate";

/** What was done to a value that broke a rule, e.g. on import. */
export type Repair =
  /** Rewritten to fit, e.g. `Apr 2022` → `2022-04`, `github.com/x` → `https://github.com/x`. */
  | { path: string; kind: "fixed"; from: string; to: string }
  /** A date whose day and month could not be told apart: only the year is kept. */
  | { path: string; kind: "yearOnly"; from: string; to: string }
  /** An end date such as "Present", stored as no date. */
  | { path: string; kind: "present"; from: string }
  /** Text cut to its maximum length. */
  | { path: string; kind: "truncated"; limit: number }
  /** A list cut to its maximum number of items. */
  | { path: string; kind: "limited"; limit: number }
  /** A value that could not be fixed and was left out. */
  | { path: string; kind: "dropped"; code: IssueCode; from?: string };

const END_DATES = new Set(["endDate"]);

/** A link written without its scheme: `github.com/jane`, `www.site.org`. */
function withScheme(value: string): string | undefined {
  const text = value.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return undefined;
  const fixed = `https://${text.replace(/^\/\//, "")}`;
  return isHttpUrl(fixed) ? fixed : undefined;
}

/** The repair of one issue, and the value to put at its path. */
function repairIssue(
  issue: ResumeIssue,
  value: unknown,
): { value: unknown; repair: Repair } {
  const { path, code } = issue;
  const text = typeof value === "string" ? value : undefined;
  const drop = { value: undefined, repair: { path, kind: "dropped", code, from: text } as Repair };

  if (code === "invalidDate" && text !== undefined) {
    const fix = normalizeDate(text);
    const parts = parsePath(path);
    const key = String(parts[parts.length - 1]);
    if (fix?.kind === "present") {
      return END_DATES.has(key)
        ? { value: undefined, repair: { path, kind: "present", from: text } }
        : drop;
    }
    if (fix?.kind === "date") {
      const kind = fix.partial ? "yearOnly" : "fixed";
      return { value: fix.value, repair: { path, kind, from: text, to: fix.value } };
    }
    return drop;
  }

  if (code === "invalidUrl" && text !== undefined) {
    const fixed = withScheme(text);
    return fixed ? { value: fixed, repair: { path, kind: "fixed", from: text, to: fixed } } : drop;
  }

  if (code === "tooLong" && text !== undefined && issue.limit !== undefined) {
    return {
      value: text.slice(0, issue.limit).trimEnd(),
      repair: { path, kind: "truncated", limit: issue.limit },
    };
  }

  if (code === "tooMany" && Array.isArray(value) && issue.limit !== undefined) {
    return {
      value: value.slice(0, issue.limit),
      repair: { path, kind: "limited", limit: issue.limit },
    };
  }

  return drop;
}

/**
 * Makes a document fit the API's rules instead of rejecting it: dates and
 * links are rewritten where their meaning is clear, long texts and lists
 * are cut, and whatever cannot be fixed is left out. Every change is listed,
 * with paths as they are in the given document.
 */
export function repairResume(content: JsonResume): {
  content: JsonResume;
  repairs: Repair[];
} {
  let current: unknown = content;
  const repairs = new Map<string, Repair>();
  const original = (path: string) => {
    const value = getAt(content, parsePath(path));
    return typeof value === "string" ? value : undefined;
  };

  // Cut lists last, so the paths of their items still point at the same items
  const issues = validateResume(content).sort(
    (a, b) => Number(a.code === "tooMany") - Number(b.code === "tooMany"),
  );
  for (const issue of issues) {
    const path = parsePath(issue.path);
    const { value, repair } = repairIssue(issue, getAt(current, path));
    current = setAt(current, path, value);
    repairs.set(issue.path, repair);
  }

  // A fix that still breaks a rule, e.g. a cut text that is not a valid link
  for (const issue of validateResume(current)) {
    current = setAt(current, parsePath(issue.path), undefined);
    repairs.set(issue.path, {
      path: issue.path,
      kind: "dropped",
      code: issue.code,
      from: original(issue.path),
    });
  }

  return { content: current as JsonResume, repairs: [...repairs.values()] };
}
