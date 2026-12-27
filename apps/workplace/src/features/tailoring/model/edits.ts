import type { TailoringService } from "@repo/api-client";
import { getAt, setAt } from "../../profile-data/model/document";
import type { JsonResume, Path } from "../../profile-data/model/types";

export type Tailoring = Awaited<ReturnType<typeof TailoringService.tailoringControllerResult>>;
export type Edit = Tailoring["edits"][number];
export type Requirement = Tailoring["vacancy"]["requirements"][number];

/** What the user decided about an edit, by its place in the list; none yet when there is no entry. */
export type Decision = { accepted: true; text: string } | { accepted: false };
export type Decisions = Readonly<Record<number, Decision>>;
/** The texts being typed, by the place of their edit in the list. */
export type Drafts = Readonly<Record<number, string>>;

/** `/work/0/highlights/2` → `["work", 0, "highlights", 2]`. */
export const pathOf = (pointer: string): Path =>
  pointer
    .split("/")
    .slice(1)
    .map((part) => (/^\d+$/.test(part) ? Number(part) : part.replace(/~1/g, "/").replace(/~0/g, "~")));

const keywordsAt = (content: JsonResume, path: Path): string[] => {
  const list = getAt(content, path);
  return Array.isArray(list) ? list.filter((item) => typeof item === "string") : [];
};

const has = (list: string[], text: string) =>
  list.some((item) => item.trim().toLowerCase() === text.trim().toLowerCase());

/**
 * Whether the edit no longer fits the profile. `changed`: it was saved since the
 * edits were made, so a list for a keyword may be of another entry by now, while
 * a text is known by itself.
 */
export function isOutdated(content: JsonResume, edit: Edit, changed: boolean): boolean {
  const path = pathOf(edit.path);
  return edit.kind === "REPLACE"
    ? getAt(content, path) !== edit.before
    : changed || has(keywordsAt(content, path), edit.text);
}

/** Whether a text is being typed that saving would leave out. */
export const hasOpenDraft = (
  content: JsonResume,
  edits: readonly Edit[],
  drafts: Drafts,
  changed: boolean,
): boolean => edits.some((edit, index) => drafts[index] !== undefined && !isOutdated(content, edit, changed));

/** The profile with the accepted edits; those that are outdated are left out. */
export function applyEdits(
  content: JsonResume,
  edits: readonly Edit[],
  decisions: Decisions,
  changed: boolean,
): { content: JsonResume; count: number } {
  let result = content;
  let count = 0;
  edits.forEach((edit, index) => {
    const decision = decisions[index];
    if (!decision?.accepted || !decision.text.trim() || isOutdated(content, edit, changed)) return;
    const path = pathOf(edit.path);
    const text = decision.text.trim();
    if (edit.kind === "REPLACE") {
      result = setAt(result, path, text);
    } else {
      const list = keywordsAt(result, path);
      // Two edits may have been changed by hand to the same keyword
      if (has(list, text)) return;
      result = setAt(result, path, [...list, text]);
    }
    count += 1;
  });
  return { content: result, count };
}

/** Edits of one section together, in the order of the editor's sections. */
export function editsBySection(
  edits: readonly Edit[],
  sections: readonly string[],
): { section: string; items: { edit: Edit; index: number }[] }[] {
  const items = edits.map((edit, index) => ({ edit, index }));
  return sections
    .map((section) => ({ section, items: items.filter(({ edit }) => pathOf(edit.path)[0] === section) }))
    .filter((group) => group.items.length > 0);
}

/** The name of the entry a path is in, such as a company. */
export function entryNameOf(content: JsonResume, path: Path): string {
  const entry = getAt(content, path.slice(0, 2)) as Record<string, unknown> | undefined;
  if (typeof entry !== "object" || entry === null) return "";
  const name = ["name", "institution", "organization", "title", "language", "position"]
    .map((key) => entry[key])
    .find((value) => typeof value === "string" && value.trim());
  return typeof name === "string" ? name : "";
}

const textAt = (content: JsonResume, path: Path): string => {
  const value = getAt(content, path);
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.filter((item) => typeof item === "string").join(", ");
  return entryNameOf(content, path);
};

/** What in the profile an edit rests on, besides the text it replaces. */
export function evidenceOf(content: JsonResume, edit: Edit): string[] {
  const texts = edit.evidence
    .filter((pointer) => pointer !== edit.path)
    .map((pointer) => textAt(content, pathOf(pointer)))
    .filter((text) => text.trim() !== "");
  return [...new Set(texts)];
}

/** The vacancy as the note a profile has about what it is meant for. */
export function projectOf(
  { title, company }: Pick<Tailoring["vacancy"], "title" | "company">,
  maxLength = Infinity,
): string {
  return [title, company]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ")
    .slice(0, maxLength)
    .replace(/[\s,]+$/, "");
}
