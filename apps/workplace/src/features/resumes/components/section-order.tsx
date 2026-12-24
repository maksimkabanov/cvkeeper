import { useState } from "react";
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
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ActionIcon, Badge, Button, Collapse, Group, Paper, Stack, Text } from "@mantine/core";
import { GripVertical } from "lucide-react";
import { useProfileT } from "../../profile-data/i18n";
import { useDragAccessibility } from "../../sortable/use-drag-accessibility";
import { hasSection } from "../../profile-data/model/entries";
import type { JsonResume } from "../../profile-data/model/types";
import { isDefaultOrder, moveSection, type ResumeSection } from "../model/settings";
import { FoldButton } from "./fold-button";

const isShown = (content: JsonResume, section: ResumeSection): boolean =>
  section === "summary" ? Boolean(content.basics?.summary?.trim()) : hasSection(content, section);

/**
 * The sections the resume has, dragged into the order of the page. The order is
 * one for all resumes, so the sections this one lacks keep their places in it.
 * Folded at first, when it only says whether the order was changed.
 */
export function SectionOrder({
  order,
  content,
  onChange,
}: {
  order: readonly ResumeSection[];
  content: JsonResume;
  /** Undefined for the default order. */
  onChange: (order: ResumeSection[] | undefined) => void;
}) {
  const { tr } = useProfileT();
  const [expanded, setExpanded] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const titleOf = (section: ResumeSection) =>
    tr(
      section === "summary"
        ? "profileEditor.fields.summary"
        : `profileEditor.sections.${section}.title`,
    );
  const accessibility = useDragAccessibility((id) => titleOf(id as ResumeSection));
  const sections = order.filter((section) => isShown(content, section));
  if (sections.length < 2) return null;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onChange(moveSection(order, sections, active.id as ResumeSection, over.id as ResumeSection));
  };

  return (
    <div>
      <Group justify="space-between" gap="xs" mb={4}>
        <FoldButton expanded={expanded} onToggle={() => setExpanded(!expanded)}>
          {tr("resumeEditor.sectionOrder")}
        </FoldButton>
        {!isDefaultOrder(order) && (
          <Group gap={4}>
            <Badge size="sm" variant="light">
              {tr("resumeEditor.sectionOrderChanged")}
            </Badge>
            <Button
              variant="subtle"
              color="gray"
              size="compact-xs"
              onClick={() => onChange(undefined)}
            >
              {tr("resumeEditor.sectionOrderReset")}
            </Button>
          </Group>
        )}
      </Group>
      <Collapse expanded={expanded} keepMounted={false}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={accessibility}
        >
          <SortableContext items={sections} strategy={verticalListSortingStrategy}>
            <Stack gap={4}>
              {sections.map((section) => (
                <SectionRow key={section} id={section} title={titleOf(section)} />
              ))}
            </Stack>
          </SortableContext>
        </DndContext>
      </Collapse>
    </div>
  );
}

function SectionRow({ id, title }: { id: ResumeSection; title: string }) {
  const { tr } = useProfileT();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <Paper
      ref={setNodeRef}
      withBorder
      radius="sm"
      px={4}
      py={2}
      shadow={isDragging ? "md" : undefined}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
        position: "relative",
      }}
    >
      <Group gap={6} wrap="nowrap">
        <ActionIcon
          ref={setActivatorNodeRef}
          variant="subtle"
          color="gray"
          style={{ cursor: isDragging ? "grabbing" : "grab", touchAction: "none" }}
          {...attributes}
          // "Sortable" in English otherwise; the instructions say it in the right language
          aria-roledescription={undefined}
          {...listeners}
          // Escape puts the section back; it must not close the dialog around too
          data-mantine-stop-propagation={isDragging || undefined}
          aria-label={`${tr("profileEditor.array.drag")}: ${title}`}
        >
          <GripVertical size={16} />
        </ActionIcon>
        <Text size="sm" truncate>
          {title}
        </Text>
      </Group>
    </Paper>
  );
}
