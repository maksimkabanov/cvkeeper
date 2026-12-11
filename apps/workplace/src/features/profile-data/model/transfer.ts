import { cleanResume } from "./document";
import { titleSchema } from "./schema";
import type { JsonResume } from "./types";
import {
  stripUnknownFields,
  validateResume,
  type ResumeIssue,
} from "./validate";

export type ImportResult =
  | {
      status: "ok";
      content: JsonResume;
      /** Fields outside JSON Resume that were dropped, e.g. `work[0].salary`. */
      removed: string[];
    }
  | { status: "invalidJson" | "notObject" }
  | { status: "invalid"; issues: ResumeIssue[] };

/**
 * Reads a JSON Resume file. Fields the API does not accept are dropped and
 * listed, blank values and `null` are removed, and whatever still breaks a
 * limit is returned as issues, so nothing is sent that the API would reject.
 */
export function parseResumeFile(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { status: "invalidJson" };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { status: "notObject" };
  }

  const { value, removed } = stripUnknownFields(parsed);
  const content = cleanResume(value);
  const issues = validateResume(content);
  if (issues.length > 0) return { status: "invalid", issues };
  return { status: "ok", content, removed };
}

/** The file a profile is exported to: a plain JSON Resume document. */
export function resumeFile(
  title: string,
  content: unknown,
): { fileName: string; text: string } {
  const base =
    title
      .trim()
      .replace(/[\\/:*?"<>|]+/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 100) || "resume";
  return {
    fileName: `${base}.json`,
    text: `${JSON.stringify(cleanResume(content), null, 2)}\n`,
  };
}

/** A title for an imported profile: the person and role, else the file name. */
export function titleForImport(fileName: string, content: JsonResume): string {
  const { name, label } = content.basics ?? {};
  const fromResume = [name, label].filter(Boolean).join(" — ");
  const fromFile = fileName.replace(/\.json$/i, "").trim();
  const title = fromResume || fromFile || "Imported resume";
  return title.slice(0, titleSchema.maxLength ?? title.length);
}
