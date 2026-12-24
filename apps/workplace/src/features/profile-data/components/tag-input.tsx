import { useState, type ClipboardEvent, type KeyboardEvent } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Group, Pill, PillsInput, Text } from "@mantine/core";
import { moveItem } from "../model/document";
import { schemaAt } from "../model/schema";
import type { Path } from "../model/types";
import { useDragAccessibility } from "../../sortable/use-drag-accessibility";
import { useProfileT } from "../i18n";
import { HINT_BELOW } from "./fields";
import { useResumeField } from "./resume-form";

/** Splits pasted text into tags: commas, semicolons and new lines. */
export function splitTags(text: string): string[] {
  return text
    .split(/[,;\n\r\t]+/)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

type TagInputProps = {
  path: Path;
  label: string;
  description?: string;
  placeholder?: string;
};

/**
 * A list of short strings (keywords, courses, roles) as sortable pills.
 * Enter or a comma adds a tag, a pasted list becomes several tags,
 * Backspace in the empty field removes the last one, a double click
 * takes a tag back into the field to fix it, and pills can be dragged.
 */
export function TagInput({ path, label, description, placeholder }: TagInputProps) {
  const { tr } = useProfileT();
  const field = useResumeField<string[]>(path);
  const tags = field.value ?? [];
  const maxTags = schemaAt(path)?.maxItems;
  const maxLength = schemaAt([...path, 0])?.maxLength;
  const [draft, setDraft] = useState("");
  const [warning, setWarning] = useState<string>();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Imported lists may repeat a tag: key each by its text and occurrence
  const ids = tags.map(
    (tag, index) => `${tag}\u0000${tags.slice(0, index).filter((t) => t === tag).length}`,
  );

  const accessibility = useDragAccessibility((id) => tags[ids.indexOf(String(id))] ?? "");

  const save = (next: string[]) => field.set(next.length > 0 ? next : undefined);

  /** Adds what it can; returns whether everything was added. */
  const addTags = (candidates: string[]): boolean => {
    const next = [...tags];
    let problem: string | undefined;
    for (const tag of candidates) {
      if (maxTags !== undefined && next.length >= maxTags) {
        problem = tr("profileEditor.tags.tooMany", { limit: maxTags });
        break;
      }
      if (maxLength !== undefined && tag.length > maxLength) {
        problem = tr("profileEditor.tags.tooLong", { limit: maxLength });
        continue;
      }
      if (next.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
        problem = tr("profileEditor.tags.duplicate", { tag });
        continue;
      }
      next.push(tag);
    }
    if (next.length !== tags.length) save(next);
    setWarning(problem);
    return problem === undefined;
  };

  const commitDraft = () => {
    const candidates = splitTags(draft);
    if (candidates.length === 0) return;
    if (addTags(candidates)) setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
      event.preventDefault();
      save(tags.slice(0, -1));
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!/[,;\n\r\t]/.test(text)) return;
    event.preventDefault();
    addTags(splitTags(text));
  };

  const edit = (index: number) => {
    setDraft(tags[index]);
    save(tags.filter((_, i) => i !== index));
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    save(moveItem(tags, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };

  const full = maxTags !== undefined && tags.length >= maxTags;

  return (
    <PillsInput
      label={label}
      description={description}
      error={warning}
      onBlur={commitDraft}
      inputWrapperOrder={HINT_BELOW}
    >
      <Pill.Group>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={accessibility}
        >
          <SortableContext items={ids} strategy={rectSortingStrategy}>
            {tags.map((tag, index) => (
              <SortableTag
                key={ids[index]}
                id={ids[index]}
                tag={tag}
                removeLabel={tr("profileEditor.tags.remove", { tag })}
                onRemove={() => save(tags.filter((_, i) => i !== index))}
                onEdit={() => edit(index)}
              />
            ))}
          </SortableContext>
        </DndContext>
        <PillsInput.Field
          value={draft}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setWarning(undefined);
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={
            full ? undefined : tags.length === 0 ? placeholder : tr("profileEditor.tags.addMore")
          }
          disabled={full}
          maxLength={maxLength}
          style={{ minWidth: 120 }}
        />
      </Pill.Group>
      {maxTags !== undefined && tags.length > maxTags * 0.8 && (
        <Group justify="flex-end" mt={2}>
          <Text size="xs" c={full ? "orange" : "dimmed"}>
            {tags.length} / {maxTags}
          </Text>
        </Group>
      )}
    </PillsInput>
  );
}

function SortableTag({
  id,
  tag,
  removeLabel,
  onRemove,
  onEdit,
}: {
  id: string;
  tag: string;
  removeLabel: string;
  onRemove: () => void;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  return (
    <Pill
      ref={setNodeRef}
      withRemoveButton
      onRemove={onRemove}
      removeButtonProps={{ "aria-label": removeLabel }}
      onDoubleClick={onEdit}
      size="md"
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        cursor: isDragging ? "grabbing" : "grab",
        zIndex: isDragging ? 10 : undefined,
        touchAction: "none",
      }}
      {...attributes}
      // "Sortable" in English otherwise; the instructions say it in the right language
      aria-roledescription={undefined}
      {...listeners}
    >
      {tag}
    </Pill>
  );
}
