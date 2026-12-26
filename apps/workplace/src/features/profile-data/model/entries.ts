import { cleanResume, getAt, moveItem, setAt } from "./document";
import {
  addWorkProject,
  newWorkId,
  ownProjects,
  projectsOf,
} from "./employer-projects";
import { schemaAt } from "./schema";
import type { JsonResume, Path } from "./types";

/** Entries that stand together on the page and move among each other. */
export type EntryList = {
  /** The list in the document. */
  path: Path;
  /** For `projects`: those of this work entry, else the user's own. */
  workId?: string;
};

type Entry = Record<string, unknown>;

const itemsOf = (content: JsonResume, { path }: EntryList): Entry[] => {
  const items = getAt(content, path);
  return Array.isArray(items) ? items : [];
};

const withItems = (content: JsonResume, { path }: EntryList, items: Entry[]): JsonResume =>
  setAt(content, path, items.length > 0 ? items : undefined);

/** The entry, or the whole section, that a path of the page belongs to. */
export function entryPathOf(path: Path): Path {
  if (path[0] !== "basics") return path.slice(0, 2);
  return path[1] === "profiles" && path.length > 2 ? path.slice(0, 3) : ["basics"];
}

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

/** The same for a list, which may be inside of an entry, as `work[1].highlights` is. */
export function followList(before: JsonResume, after: JsonResume, path: Path): Path | undefined {
  if (path.length < 3) return path;
  const entry = followEntry(before, after, path.slice(0, 2));
  return entry && [...entry, ...path.slice(2)];
}

/** Splits the path of an entry, `work[2]`, into its list and its index. */
export function placeOf(
  content: JsonResume,
  path: Path,
): { list: EntryList; index: number } | undefined {
  const index = path[path.length - 1];
  const inSection = path.length === 2 && path[0] !== "basics";
  const inProfiles = path.length === 3 && path[0] === "basics" && path[1] === "profiles";
  if (typeof index !== "number" || !(inSection || inProfiles)) return undefined;
  const list: EntryList = { path: path.slice(0, -1) };
  if (path[0] === "projects" && !ownProjects(content).includes(index)) {
    list.workId = content.projects?.[index]?.workId;
  }
  return { list, index };
}

/** Indexes in the document of the entries of a list, in the order they show. */
export function indexesOf(content: JsonResume, list: EntryList): number[] {
  if (list.workId) return projectsOf(content, list.workId);
  if (list.path[0] === "projects") return ownProjects(content);
  return itemsOf(content, list).map((_, index) => index);
}

/** Whether the API takes one more entry; the limit holds for all projects together. */
export function canAdd(content: JsonResume, list: EntryList): boolean {
  return itemsOf(content, list).length < (schemaAt(list.path)?.maxItems ?? Infinity);
}

/** Adds an empty entry after the one at `after`, else to the end. Returns its index. */
export function addEntry(
  content: JsonResume,
  list: EntryList,
  after?: number,
): { content: JsonResume; index: number } {
  if (list.workId) {
    const workIndex = (content.work ?? []).findIndex((item) => item.id === list.workId);
    return addWorkProject(content, workIndex, after);
  }
  const items = [...itemsOf(content, list)];
  const index = after === undefined ? items.length : after + 1;
  items.splice(index, 0, list.path[0] === "work" ? { id: newWorkId() } : {});
  return { content: withItems(content, list, items), index };
}

/** The index an entry gets when it moves `by` places in its list, if it can. */
export function movedIndex(
  content: JsonResume,
  list: EntryList,
  index: number,
  by: number,
): number | undefined {
  const indexes = indexesOf(content, list);
  const position = indexes.indexOf(index);
  return position < 0 ? undefined : indexes[position + by];
}

/** Moves an entry `by` places among those of its list; others of the document's list stay. */
export function moveEntry(
  content: JsonResume,
  list: EntryList,
  index: number,
  by: number,
): JsonResume {
  if (movedIndex(content, list, index, by) === undefined) return content;
  const indexes = indexesOf(content, list);
  const items = itemsOf(content, list);
  const position = indexes.indexOf(index);
  const reordered = moveItem(
    indexes.map((place) => items[place]),
    position,
    position + by,
  );
  const next = [...items];
  indexes.forEach((place, at) => {
    next[place] = reordered[at];
  });
  return withItems(content, list, next);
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
    const blank = indexesOf(kept, list).filter((index) => isBlankEntry(kept, list, index));
    return blank.reduceRight((rest, index) => removeEntry(rest, list, index), kept);
  }, content);
}

/** Whether a resume says more than whose it is: before that its page is blank, with nothing to click. */
export const hasSubstance = (content: JsonResume): boolean =>
  Boolean(content.basics?.label?.trim() || content.basics?.summary?.trim()) ||
  LISTS.some((section) => hasSection(content, section));
