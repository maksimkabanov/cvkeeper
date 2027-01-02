import { cleanResume, getAt, setAt } from "./document";
import {
  newWorkId,
  ownProjects,
  projectsOf,
} from "./employer-projects";
import { schemaAt } from "./schema";
import type { JsonResume, Path } from "./types";

/** A list of entries. */
export type EntryList = {
  /** The list in the document. */
  path: Path;
};

type Entry = Record<string, unknown>;

const itemsOf = (content: JsonResume, { path }: EntryList): Entry[] => {
  const items = getAt(content, path);
  return Array.isArray(items) ? items : [];
};

const withItems = (content: JsonResume, { path }: EntryList, items: Entry[]): JsonResume =>
  setAt(content, path, items.length > 0 ? items : undefined);

/**
 * Where the entry at `path` is after one change of the document: known by being the same object,
 * or by its place when the list only had an entry edited. `undefined` when it is gone.
 */
export function followEntry(before: JsonResume, after: JsonResume, path: Path): Path | undefined {
  const index = path[path.length - 1];
  if (typeof index !== "number") return path;
  const list = path.slice(0, -1);
  const [was, now] = [getAt(before, list), getAt(after, list)];
  if (was === now) return path;
  if (!Array.isArray(was) || !Array.isArray(now)) return undefined;
  const found = now.indexOf(was[index]);
  if (found >= 0) return [...list, found];
  return was.length === now.length ? path : undefined;
}

/** The same for any path: a section stays, and what is inside of an entry goes with it. */
export function followList(before: JsonResume, after: JsonResume, path: Path): Path | undefined {
  const entry = followEntry(before, after, path.slice(0, 2));
  return entry && [...entry, ...path.slice(2)];
}

/** Indexes in the document of the entries a section shows: of the projects, those done at no company. */
export function indexesOf(content: JsonResume, list: EntryList): number[] {
  if (list.path[0] === "projects") return ownProjects(content);
  return itemsOf(content, list).map((_, index) => index);
}

/** Whether the API takes one more entry; the limit holds for all projects together. */
export function canAdd(content: JsonResume, list: EntryList): boolean {
  return itemsOf(content, list).length < (schemaAt(list.path)?.maxItems ?? Infinity);
}

/** Adds an empty entry to the end. Returns its index. */
export function addEntry(
  content: JsonResume,
  list: EntryList,
): { content: JsonResume; index: number } {
  const items = itemsOf(content, list);
  const entry = list.path[0] === "work" ? { id: newWorkId() } : {};
  return { content: withItems(content, list, [...items, entry]), index: items.length };
}

/** Removes an entry. A work entry with projects is asked about by `useRemoveEntry`. */
export function removeEntry(content: JsonResume, list: EntryList, index: number): JsonResume {
  return withItems(
    content,
    list,
    itemsOf(content, list).filter((_, place) => place !== index),
  );
}

/**
 * Puts a removed entry back where it was, or to the end of a list that got shorter.
 * A project whose company is gone meanwhile becomes the user's own.
 */
export function restoreEntry(
  content: JsonResume,
  list: EntryList,
  index: number,
  entry: unknown,
): JsonResume {
  const items = [...itemsOf(content, list)];
  let restored = entry as Entry;
  const { workId } = restored;
  if (workId !== undefined && !content.work?.some(({ id }) => id === workId)) {
    restored = { ...restored };
    delete restored.workId;
  }
  items.splice(index, 0, restored);
  return withItems(content, list, items);
}

/**
 * Whether nothing was filled in: the links of a new entry are not the user's.
 * A work entry with projects is not blank, as they would lose their company.
 */
export function isBlankEntry(content: JsonResume, list: EntryList, index: number): boolean {
  const entry = { ...itemsOf(content, list)[index] };
  if (list.path[0] === "work" && projectsOf(content, content.work?.[index]?.id).length > 0) {
    return false;
  }
  delete entry.id;
  if (entry.workId !== undefined) delete entry.entity;
  delete entry.workId;
  return Object.keys(cleanResume(entry)).length === 0;
}

/**
 * Whether the resume has a section, not counting blank entries. Those of the section
 * that is `open` count too: the user has just added them.
 */
export function hasSection(content: JsonResume, section: keyof JsonResume, open = false): boolean {
  const list: EntryList = { path: [section] };
  return indexesOf(content, list).some((index) => open || !isBlankEntry(content, list, index));
}

/** Adds an entry to the end of a list, unless the last one is still blank or the list is full. */
export function openEntry(
  content: JsonResume,
  list: EntryList,
): { content: JsonResume; index: number | undefined } {
  const last = indexesOf(content, list).pop();
  if (last !== undefined && isBlankEntry(content, list, last)) return { content, index: last };
  return canAdd(content, list) ? addEntry(content, list) : { content, index: undefined };
}

/** The sections with a list of entries. */
const LISTS = [
  "work",
  "projects",
  "skills",
  "education",
  "languages",
  "volunteer",
  "certificates",
  "awards",
  "publications",
  "interests",
  "references",
] as const satisfies readonly (keyof JsonResume)[];

/**
 * The document without the entries nobody filled in, or a template would show a heading with nothing below it.
 * The same object when there are none.
 */
export function withoutBlankEntries(content: JsonResume, sections: readonly (keyof JsonResume)[] = LISTS): JsonResume {
  return sections.reduce((kept, section) => {
    const list: EntryList = { path: [section] };
    // Of the projects, those of a company too
    const blank = itemsOf(kept, list).flatMap((_, index) => (isBlankEntry(kept, list, index) ? index : []));
    return blank.reduceRight((rest, index) => removeEntry(rest, list, index), kept);
  }, content);
}

/** Whether a resume says more than whose it is: before that its page is blank, with nothing to click. */
export const hasSubstance = (content: JsonResume): boolean =>
  Boolean(content.basics?.label?.trim() || content.basics?.summary?.trim()) ||
  LISTS.some((section) => hasSection(content, section));
