import { useEffect, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useRemoveWork } from "../../profile-data/components/sections/use-remove-work";
import { useProfileT } from "../../profile-data/i18n";
import { getAt } from "../../profile-data/model/document";
import { projectsOf } from "../../profile-data/model/employer-projects";
import {
  isBlankEntry,
  moveEntry,
  removeEntry,
  restoreEntry,
  type EntryList,
} from "../../profile-data/model/entries";
import type { JsonResume } from "../../profile-data/model/types";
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

const REMOVED_NOTICE = "page-entry-removed";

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
  showAll: () => void;
  back: (steps?: number) => void;
  close: () => void;
};

/** Opens and closes what is edited on the page, and adds, moves and removes entries. */
export function useEntryActions(
  editing: Editing | undefined,
  setEditing: (editing: Editing | undefined) => void,
): PageActions {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const removeWork = useRemoveWork();

  // "Undo" is about this document: it goes when another one or the form takes its place
  useEffect(() => () => void notifications.hide(REMOVED_NOTICE), []);

  const latest = useRef<EditState>({ content, editing });
  useLayoutEffect(() => {
    latest.current = { content, editing };
  });

  /** What is open now. Fields finish what was typed when they lose the focus: a tag, a date. */
  const current = (): EditState => {
    const field = document.activeElement;
    if (field instanceof HTMLElement && field.matches("input, textarea")) {
      flushSync(() => field.blur());
    }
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

  const remove = (list: EntryList, index: number) => {
    const { content: doc } = current();
    if (list.path[0] === "work" && projectsOf(doc, doc.work?.[index]?.id).length > 0) {
      return removeWork(index, (next) => {
        const state = latest.current;
        setEditing(followed(state.content, next, state.editing));
      });
    }
    const entry = getAt(doc, [...list.path, index]);
    const blank = isBlankEntry(doc, list, index);
    changeEntries((now) => removeEntry(now, list, index));
    if (blank) return;
    notifications.hide(REMOVED_NOTICE);
    notifications.show({
      id: REMOVED_NOTICE,
      autoClose: 10_000,
      message: (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm">{tr("profileEditor.page.removed")}</Text>
          <Button
            variant="light"
            size="xs"
            onClick={() => {
              notifications.hide(REMOVED_NOTICE);
              changeEntries((now) => restoreEntry(now, list, index, entry));
            }}
          >
            {tr("profileEditor.page.undo")}
          </Button>
        </Group>
      ),
    });
  };

  return {
    edit: (mark) => run((state) => editMark(state, mark)),
    add: (list, box, after) => run((state) => addOnPage(state, list, box, after)),
    move,
    remove,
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
