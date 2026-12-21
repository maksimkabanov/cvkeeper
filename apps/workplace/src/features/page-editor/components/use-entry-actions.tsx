import { useEffect } from "react";
import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useRemoveWork } from "../../profile-data/components/sections/use-remove-work";
import { useProfileT } from "../../profile-data/i18n";
import { getAt } from "../../profile-data/model/document";
import { projectsOf } from "../../profile-data/model/employer-projects";
import { parsePath, pathKey, type Path } from "../../profile-data/model/types";
import {
  addEntry,
  isBlankEntry,
  moveEntry,
  movedIndex,
  pathWithout,
  placeOf,
  removeEntry,
  restoreEntry,
  type EntryList,
} from "../../profile-data/model/entries";
import type { Box, Mark } from "../model/marks";

/** The mark being edited, as it was when clicked. */
export type Editing = Mark & {
  /** A new entry: it goes away again when nothing is filled in. */
  added?: boolean;
};

const REMOVED_NOTICE = "page-entry-removed";

export type EntryActions = ReturnType<typeof useEntryActions>;

/** Opens and closes what is edited on the page, and adds, moves and removes entries. */
export function useEntryActions(
  editing: Editing | undefined,
  setEditing: (editing: Editing | undefined) => void,
) {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const removeWork = useRemoveWork();

  // "Undo" is about this document: it goes when another one or the form takes its place
  useEffect(() => () => void notifications.hide(REMOVED_NOTICE), []);

  /** The new entry that was left blank, if any. */
  const added = editing?.added ? parsePath(editing.path) : undefined;
  const addedPlace = added && placeOf(content, added);
  const isLeftBlank =
    addedPlace !== undefined && isBlankEntry(content, addedPlace.list, addedPlace.index);
  const pathAfterLeaving = (path: Path) => (added && isLeftBlank ? pathWithout(path, added) : path);

  /** Edits another mark, or nothing. A new entry left blank is removed. */
  const edit = (next: Editing | undefined) => {
    if (addedPlace && isLeftBlank && next?.path !== editing?.path) {
      const { list, index } = addedPlace;
      // Asked again: a field may have put its last text into the document just now
      update((doc) => (isBlankEntry(doc, list, index) ? removeEntry(doc, list, index) : doc));
      if (next) return setEditing({ ...next, path: pathKey(pathAfterLeaving(parsePath(next.path))) });
    }
    setEditing(next);
  };

  /** Adds an entry after the one at `after`, else to the end, and edits it at `box` until the page shows it. */
  const add = (list: EntryList, box: Box, after?: number) => {
    const base =
      addedPlace && isLeftBlank ? removeEntry(content, addedPlace.list, addedPlace.index) : content;
    const place = after === undefined ? undefined : pathAfterLeaving([...list.path, after])[list.path.length];
    const next = addEntry(base, list, typeof place === "number" ? place : undefined);
    update(() => next.content);
    setEditing({ ...box, path: pathKey([...list.path, next.index]), fields: [], added: true });
  };

  const move = (list: EntryList, index: number, by: number) => {
    const to = movedIndex(content, list, index, by);
    if (to === undefined) return;
    update((doc) => moveEntry(doc, list, index, by));
    // The form stays with its entry; that of a neighbour would show other data now
    const path = pathKey([...list.path, index]);
    setEditing(
      editing?.path === path ? { ...editing, path: pathKey([...list.path, to]) } : undefined,
    );
  };

  const remove = (list: EntryList, index: number) => {
    if (list.path[0] === "work" && projectsOf(content, content.work?.[index]?.id).length > 0) {
      return removeWork(index, () => setEditing(undefined));
    }
    const entry = getAt(content, [...list.path, index]);
    const blank = isBlankEntry(content, list, index);
    update((doc) => removeEntry(doc, list, index));
    setEditing(undefined);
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
              update((doc) => restoreEntry(doc, list, index, entry));
            }}
          >
            {tr("profileEditor.page.undo")}
          </Button>
        </Group>
      ),
    });
  };

  return { edit, add, move, remove };
}
