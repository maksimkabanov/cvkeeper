import type { UniqueIdentifier } from "@dnd-kit/core";
import { useProfileT } from "../profile-data/i18n";
import { dragAnnouncements } from "./announcements";

/** The `accessibility` of a `DndContext` with a sortable list, in the language of the interface. */
export function useDragAccessibility(titleOf: (id: UniqueIdentifier) => string) {
  const { tr } = useProfileT();
  return {
    announcements: dragAnnouncements(tr, titleOf),
    screenReaderInstructions: { draggable: tr("sortable.instructions") },
  };
}
