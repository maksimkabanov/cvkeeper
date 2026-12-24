import type { Announcements, Over, UniqueIdentifier } from "@dnd-kit/core";

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** Where a dragged item is, counted from one, as `@dnd-kit/sortable` keeps it. */
const placeOf = (over: Over | null) => {
  const sortable = over?.data.current?.sortable as { index: number; items: unknown[] } | undefined;
  return sortable && { position: sortable.index + 1, total: sortable.items.length };
};

/**
 * What a screen reader says while an item of a list is dragged. The texts of
 * dnd-kit itself are in English only and name items by their ids.
 */
export function dragAnnouncements(
  tr: Translate,
  titleOf: (id: UniqueIdentifier) => string,
): Announcements {
  return {
    onDragStart: ({ active }) => tr("sortable.lifted", { title: titleOf(active.id) }),
    onDragOver: ({ active, over }) => {
      const place = placeOf(over);
      return place && tr("sortable.moved", { title: titleOf(active.id), ...place });
    },
    onDragEnd: ({ active, over }) => {
      const title = titleOf(active.id);
      const place = placeOf(over);
      return place ? tr("sortable.dropped", { title, ...place }) : tr("sortable.cancelled", { title });
    },
    onDragCancel: ({ active }) => tr("sortable.cancelled", { title: titleOf(active.id) }),
  };
}
