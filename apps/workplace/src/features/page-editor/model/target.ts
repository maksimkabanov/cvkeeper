import { LIST_SECTIONS } from "../../profile-data/components/sections/definitions";
import { getAt } from "../../profile-data/model/document";
import { followList } from "../../profile-data/model/entries";
import { ownProjects } from "../../profile-data/model/employer-projects";
import { parsePath, pathKey, type JsonResume, type Path } from "../../profile-data/model/types";
import { contains, markAt, type Mark } from "./marks";

/** What one form on the page edits. */
export type Block = {
  /** The basics, the summary (`basics.summary`), a section (`work`) or an entry of one (`work[0]`). */
  path: string;
  /** The field or the entry in it to put the cursor in. */
  focus?: Path;
};

/** A name of a field in the document, and nothing that could mean more in a selector. */
const FIELD = /^\w+$/;

/**
 * The block a mark belongs to: an entry, or all of a section whose entries are `short`. `undefined` for anything the
 * editor does not know: the page the marks come from is not trusted.
 */
export function blockOf({ path: key, fields }: Pick<Mark, "path" | "fields">, content: JsonResume): Block | undefined {
  const path = parsePath(key);
  const [id, index] = path;
  const within = fields.length > 0 ? [...path, fields[0]] : path;
  if (!within.every((part) => typeof part === "number" || FIELD.test(part))) return undefined;

  if (id === "basics") {
    const summary = within.length === 2 && within[1] === "summary";
    return { path: summary ? "basics.summary" : id, focus: within.length > 1 ? within : undefined };
  }
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  if (!section) return undefined;
  if (path.length === 1) return fields.length === 0 ? { path: section.id } : undefined;
  if (typeof index !== "number" || getAt(content, [id, index]) === undefined) return undefined;
  if (section.short) return { path: section.id, focus: within };
  return { path: pathKey([id, index]), focus: within.length > 2 ? within : undefined };
}

/** The block at a point of the page, with the cursor for what is right under it. */
export function blockAt(
  marks: readonly Mark[],
  content: JsonResume,
  x: number,
  y: number,
  accepts: (mark: Mark) => boolean,
): Block | undefined {
  const mark = markAt(marks, x, y, (candidate) => accepts(candidate) && blockOf(candidate, content) !== undefined);
  return mark && blockOf(mark, content);
}

/** Where every block is on the page, in its order: several boxes for one split between pages or columns. */
export function blocksOf(marks: readonly Mark[], content: JsonResume): Map<string, Mark[]> {
  const blocks = new Map<string, Mark[]>();
  for (const mark of marks) {
    const path = blockOf(mark, content)?.path;
    if (!path) continue;
    const boxes = blocks.get(path) ?? [];
    if (!boxes.some((box) => contains(box, mark))) blocks.set(path, [...boxes, mark]);
  }
  return blocks;
}

/** The same block after entries were added or removed elsewhere; `undefined` when it is gone. */
export function followBlock(before: JsonResume, after: JsonResume, { path, focus }: Block): Block | undefined {
  const [now, then] = [parsePath(path), focus].map((place) => place && followList(before, after, place));
  return now && { path: pathKey(now), focus: then };
}

/** What a form leads back to: the company of a project, the section of an entry, all of the basics. */
export function parentOf(key: string, content: JsonResume): string | undefined {
  const [id, index] = parsePath(key);
  if (index === undefined) return undefined;
  if (id === "projects" && typeof index === "number" && !ownProjects(content).includes(index)) {
    const company = (content.work ?? []).findIndex((entry) => entry.id === content.projects?.[index]?.workId);
    return pathKey(["work", company]);
  }
  return String(id);
}

/**
 * Whether a path leads to the same place in both documents: no list on its
 * way got longer, shorter or another order. The page on the screen may be a moment older than the document,
 * and a click on it must not change the neighbour of what was clicked.
 */
export function samePlace(shown: unknown, content: unknown, path: Path): boolean {
  return path.every((part, index) => {
    if (typeof part !== "number") return true;
    const [before, now] = [shown, content].map((root) => getAt(root, path.slice(0, index)));
    if (!Array.isArray(before) || !Array.isArray(now) || before.length !== now.length) return false;
    const item = JSON.stringify(before[part]);
    // What stood here was changed, unless it stands somewhere else now
    return (
      JSON.stringify(now[part]) === item || !now.some((other) => JSON.stringify(other) === item)
    );
  });
}
