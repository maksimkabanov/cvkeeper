import { renameAliases } from "./aliases";
import { cleanResume, setAt } from "./document";
import { linkProjects } from "./employer-projects";
import { repairResume, type Repair } from "./repair";
import { titleSchema } from "./schema";
import { isStoredPhoto } from "./stored-photo";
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
  const cleaned = cleanResume(value);
  // An address of this site is of the account the document was copied from
  const foreign = isStoredPhoto(cleaned.basics?.image) ? cleaned.basics.image : undefined;
  const repaired = repairResume(foreign ? setAt(cleaned, ["basics", "image"], undefined) : cleaned);
  const { content, linked } = linkProjects(cleanResume(repaired.content));
  return {
    content,
    removed,
    repairs: [
      ...aliased.renamed.map(({ path, to }): Repair => ({ path, kind: "renamed", to })),
      ...(foreign ? [{ path: "basics.image", kind: "dropped", code: "invalidImage", from: foreign } as const] : []),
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

/** The title suggested for an imported profile: its file name, else `fallback`. */
export function titleForImport(fileName: string, fallback: string): string {
  const title = fileName.replace(/\.(json|pdf)$/i, "").trim() || fallback;
  return title.slice(0, titleSchema.maxLength ?? title.length);
}
