import { renameAliases } from "./aliases";
import { cleanResume } from "./document";
import { linkProjects } from "./employer-projects";
import { repairResume, type Repair } from "./repair";
import { titleSchema } from "./schema";
import type { JsonResume } from "./types";
import { stripUnknownFields } from "./validate";

/** A document made to fit the API's rules, and what was changed for that. */
export type ImportedDocument = {
  content: JsonResume;
  /** Fields outside JSON Resume that were dropped, e.g. `work[0].salary`. */
  removed: string[];
  /** Fields moved to their JSON Resume name, then values that broke a rule: fixed, cut or left out. */
  repairs: Repair[];
  /** Projects put under a work entry by their `entity`. */
  linked: number;
};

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

/**
 * Takes a JSON Resume document without rejecting it for a few bad values.
 * Fields other tools name differently are moved to their JSON Resume name
 * (e.g. `work[].technologies` → `work[].keywords`), fields the API does not
 * accept are dropped, blank values and `null` are
 * removed, and values that break a rule are fixed where their meaning is
 * clear (dates, links) or left out. Everything dropped or changed is
 * listed, so nothing is sent that the API would reject. Projects are
 * linked to their work entries (see `linkProjects`).
 */
export function importDocument(document: object): ImportedDocument {
  const aliased = renameAliases(document);
  const { value, removed } = stripUnknownFields(aliased.value);
  const repaired = repairResume(cleanResume(value));
  const { content, linked } = linkProjects(cleanResume(repaired.content));
  return {
    content,
    removed,
    repairs: [
      ...aliased.renamed.map(({ path, to }): Repair => ({ path, kind: "renamed", to })),
      ...repaired.repairs,
    ],
    linked,
  };
}

/**
 * Paths of dropped fields with the item indexes folded, so a field that
 * every item has is listed once: `work[0].id`, `work[1].id` → `work[].id` ×2.
 */
export function foldPaths(paths: string[]): { path: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const path of paths) {
    const folded = path.replace(/\[\d+\]/g, "[]");
    counts.set(folded, (counts.get(folded) ?? 0) + 1);
  }
  return [...counts].map(([path, count]) => ({ path, count }));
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

/** The title suggested for an imported profile: its file name, else `fallback`. */
export function titleForImport(fileName: string, fallback: string): string {
  const title = fileName.replace(/\.(json|pdf)$/i, "").trim() || fallback;
  return title.slice(0, titleSchema.maxLength ?? title.length);
}
