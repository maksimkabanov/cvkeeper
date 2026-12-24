import { useCallback, useEffect, useRef, type RefObject } from "react";
import { Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useProfileT } from "../i18n";
import { followList, restoreEntry } from "../model/entries";
import type { JsonResume, Path } from "../model/types";

export type Removal = { path: Path; index: number; entry: unknown };

/** Changes the document by a function of it. */
export type Update = (edit: (content: JsonResume) => JsonResume) => void;

let lastId = 0;

/**
 * Offers to bring back what was removed, each removal for itself. The offers follow their lists while
 * the document changes, and end with the list, with the editor and when the document is `replaced`.
 */
export function useUndoRemoval(content: JsonResume, replaced: unknown, restore: RefObject<Update>) {
  const { tr } = useProfileT();
  const offers = useRef(new Map<string, Removal>());
  const before = useRef(content);

  useEffect(() => {
    for (const [id, removal] of offers.current) {
      const path = followList(before.current, content, removal.path);
      if (path) offers.current.set(id, { ...removal, path });
      else notifications.hide(id);
    }
    before.current = content;
  }, [content]);

  useEffect(() => {
    const shown = offers.current;
    return () => {
      for (const id of shown.keys()) notifications.hide(id);
      shown.clear();
    };
  }, [replaced]);

  return useCallback(
    (removal: Removal) => {
      lastId += 1;
      const id = `entry-removed-${lastId}`;
      offers.current.set(id, removal);
      const undo = () => {
        const offer = offers.current.get(id);
        notifications.hide(id);
        offers.current.delete(id);
        if (offer) restore.current((doc) => restoreEntry(doc, offer, offer.index, offer.entry));
      };
      notifications.show({
        id,
        autoClose: 10_000,
        onClose: () => offers.current.delete(id),
        message: (
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm">{tr("profileEditor.page.removed")}</Text>
            <Button variant="light" size="xs" onClick={undo}>
              {tr("profileEditor.page.undo")}
            </Button>
          </Group>
        ),
      });
    },
    [tr, restore],
  );
}
