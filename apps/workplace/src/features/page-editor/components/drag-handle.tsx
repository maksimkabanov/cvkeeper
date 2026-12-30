import { useDraggable } from "@dnd-kit/core";
import { ActionIcon } from "@mantine/core";
import { GripVertical } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";

/** Drags an item of the page (`DropItem`) with the mouse. The keyboard and fingers have the arrows. */
export function DragHandle({ itemKey, disabled }: { itemKey: string; disabled: boolean }) {
  const { tr } = useProfileT();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: itemKey, disabled });
  return (
    <ActionIcon
      ref={setNodeRef}
      variant="subtle"
      color="gray"
      tabIndex={-1}
      disabled={disabled}
      aria-label={tr("profileEditor.array.drag")}
      className="data-disabled:bg-transparent data-disabled:opacity-30"
      style={{ cursor: isDragging ? "grabbing" : "grab" }}
      {...listeners}
    >
      <GripVertical size={16} />
    </ActionIcon>
  );
}
