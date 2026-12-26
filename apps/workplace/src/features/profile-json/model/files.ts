import { cleanResume } from "../../profile-data/model/document";
import { importDocument, type ImportedDocument } from "../../profile-data/model/transfer";

export type ImportResult =
  | ({ status: "ok" } & ImportedDocument)
  | { status: "invalidJson" | "notObject" };

/** Reads a JSON Resume file. */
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
  return { status: "ok", ...importDocument(parsed) };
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
