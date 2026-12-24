import {
  addEntry,
  entryPathOf,
  isBlankEntry,
  placeOf,
  removeEntry,
  type EntryList,
} from "../../profile-data/model/entries";
import { getAt } from "../../profile-data/model/document";
import { parsePath, pathKey, type JsonResume, type Path } from "../../profile-data/model/types";
import type { Box, Mark } from "./marks";

/** The mark being edited, as it was when clicked. */
export type Editing = Mark & {
  /** A new entry: it goes away again when nothing is filled in. */
  added?: boolean;
  /** Every field of the entry is shown, not only those of the mark. */
  all?: boolean;
  /** The form this one was opened from, to go back to. */
  from?: Editing;
};

/** The document with the form open over it: they change together, as paths lead into the document. */
export type EditState = { content: JsonResume; editing: Editing | undefined };

const entryOf = ({ path }: Editing): Path => entryPathOf(parsePath(path));
const isSameEntry = (a: Editing, b: Editing) => pathKey(entryOf(a)) === pathKey(entryOf(b));

/** How many forms there are to go back through until none is open. */
export const depthOf = (editing: Editing | undefined): number =>
  editing ? 1 + depthOf(editing.from) : 0;

/**
 * The same forms after entries were added, moved or removed. An entry is known by being the same object
 * in both documents. The form of one that is gone gives way to the form it was opened from.
 */
export function followed(
  before: JsonResume,
  after: JsonResume,
  editing: Editing | undefined,
): Editing | undefined {
  if (!editing) return undefined;
  const from = followed(before, after, editing.from);
  const entry = entryOf(editing);
  const index = entry[entry.length - 1];
  if (typeof index !== "number") return { ...editing, from };
  const list = entry.slice(0, -1);
  const items = getAt(after, list);
  const now = Array.isArray(items) ? items.indexOf(getAt(before, entry)) : -1;
  if (now < 0) return from;
  const rest = parsePath(editing.path).slice(entry.length);
  return { ...editing, path: pathKey([...list, now, ...rest]), from };
}

/** Goes back `steps` forms. A new entry left blank is removed on the way. */
export function goBack({ content, editing }: EditState, steps = 1): EditState {
  if (!editing || steps <= 0) return { content, editing };
  const place = placeOf(content, entryOf(editing));
  const goes =
    editing.added === true &&
    place !== undefined &&
    // Its other form is still open
    !(editing.from && isSameEntry(editing, editing.from)) &&
    isBlankEntry(content, place.list, place.index);
  const next = goes ? removeEntry(content, place.list, place.index) : content;
  return goBack({ content: next, editing: followed(content, next, editing.from) }, steps - 1);
}

/** Closes every form. */
export const closeAll = (state: EditState): EditState => goBack(state, Infinity);

/** Edits what was clicked on the page, in place of what was open. */
export function editMark(state: EditState, mark: Mark): EditState {
  let from = state.editing;
  let added = false;
  // Another part of the same entry: a new one is still new
  while (from && isSameEntry(from, mark)) {
    added ||= from.added === true;
    from = from.from;
  }
  if (from !== state.editing) {
    return { content: state.content, editing: { ...mark, added, from } };
  }
  const { content } = closeAll(state);
  return { content, editing: followed(state.content, content, mark) };
}

/** Edits a part of what is open, with a way back to it. */
export const editFrom = ({ content, editing }: EditState, mark: Mark): EditState => ({
  content,
  editing: { ...mark, from: editing },
});

/**
 * Adds an entry after the one at `after`, else to the end, and edits it at `box` until the page shows it,
 * with a way back to the form it is added from.
 */
export function addFrom(state: EditState, list: EntryList, box: Box, after?: number): EditState {
  const { content, index } = addEntry(state.content, list, after);
  if (index < 0) return state;
  return {
    content,
    editing: {
      ...box,
      path: pathKey([...list.path, index]),
      fields: [],
      added: true,
      from: followed(state.content, content, state.editing),
    },
  };
}

const isOpen = (editing: Editing | undefined, entry: Path): boolean =>
  editing !== undefined &&
  (pathKey(entryOf(editing)) === pathKey(entry) || isOpen(editing.from, entry));

/** Adds an entry from the page, in place of what was open. */
export function addOnPage(state: EditState, list: EntryList, box: Box, after?: number): EditState {
  const company = (state.content.work ?? []).findIndex(({ id }) => id !== undefined && id === list.workId);
  // Closing its form would remove a new company that is still blank
  if (company >= 0 && isOpen(state.editing, ["work", company])) return addFrom(state, list, box, after);
  const closed = closeAll(state);
  if (after === undefined) return addFrom(closed, list, box);
  const items = getAt(closed.content, list.path);
  const place = Array.isArray(items) ? items.indexOf(getAt(state.content, [...list.path, after])) : -1;
  return addFrom(closed, list, box, place < 0 ? undefined : place);
}
