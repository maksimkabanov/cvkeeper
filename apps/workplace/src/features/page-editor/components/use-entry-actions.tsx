import { useLayoutEffect, useRef } from "react";
import { finishTyping } from "../../profile-data/components/finish-typing";
import { useRestoreThrough, useResumeDocument } from "../../profile-data/components/resume-form";
import { useRemoveEntry } from "../../profile-data/components/use-remove-entry";
import { moveItem, setAt, getAt } from "../../profile-data/model/document";
import { moveEntry, type EntryList } from "../../profile-data/model/entries";
import type { JsonResume, Path } from "../../profile-data/model/types";
import {
  addFrom,
  addOnPage,
  closeAll,
  editFrom,
  editMark,
  followed,
  goBack,
  type Editing,
  type EditState,
} from "../model/editing";
import type { Box, Mark } from "../model/marks";

/** What can be done with entries: from the page, or from the form open over it. */
export type EntryActions = {
  edit: (mark: Mark) => void;
  add: (list: EntryList, box: Box, after?: number) => void;
  move: (list: EntryList, index: number, by: number) => void;
  remove: (list: EntryList, index: number) => void;
};

export type PageActions = EntryActions & {
  /** The same from the open form: what they open leads back to it. */
  inForm: EntryActions;
  /** Moves a line of a list inside of an entry: a bullet or a tag. */
  moveLine: (list: Path, from: number, to: number) => void;
  showAll: () => void;
  back: (steps?: number) => void;
  close: () => void;
};

/** Opens and closes what is edited on the page, and adds, moves and removes entries. */
export function useEntryActions(
  editing: Editing | undefined,
  setEditing: (editing: Editing | undefined) => void,
): PageActions {
  const { content, update } = useResumeDocument();
  const removeEntry = useRemoveEntry();

  const latest = useRef<EditState>({ content, editing });
  useLayoutEffect(() => {
    latest.current = { content, editing };
  });

  /** What is open now, with what was typed. */
  const current = (): EditState => {
    finishTyping();
    return latest.current;
  };
  const run = (change: (state: EditState) => EditState) => {
    const before = current();
    const next = change(before);
    if (next.content !== before.content) update(() => next.content);
    setEditing(next.editing);
  };
  /** Changes the document; the open forms stay with their entries. */
  const changeEntries = (change: (doc: JsonResume) => JsonResume) =>
    run((state) => {
      const next = change(state.content);
      return { content: next, editing: followed(state.content, next, state.editing) };
    });

  const move = (list: EntryList, index: number, by: number) =>
    changeEntries((doc) => moveEntry(doc, list, index, by));

  // Entries brought back move the others: the open forms stay with theirs
  useRestoreThrough(changeEntries);

  const remove = (list: EntryList, index: number) => {
    current();
    removeEntry(list, index, (next) => {
      const { content: doc, editing: open } = latest.current;
      setEditing(followed(doc, next, open));
    });
  };

  return {
    edit: (mark) => run((state) => editMark(state, mark)),
    add: (list, box, after) => run((state) => addOnPage(state, list, box, after)),
    move,
    remove,
    moveLine: (list, from, to) =>
      changeEntries((doc) => {
        const lines = getAt(doc, list);
        return Array.isArray(lines) ? setAt(doc, list, moveItem(lines, from, to)) : doc;
      }),
    inForm: {
      edit: (mark) => run((state) => editFrom(state, mark)),
      add: (list, box, after) => run((state) => addFrom(state, list, box, after)),
      move,
      remove,
    },
    showAll: () => run(({ content: doc, editing: open }) => ({ content: doc, editing: open && { ...open, all: true } })),
    back: (steps) => run((state) => goBack(state, steps)),
    close: () => run(closeAll),
  };
}
