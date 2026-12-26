import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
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
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Collapse,
  Group,
  Menu,
  Paper,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import {
  ChevronDown,
  ChevronRight,
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  CodeXml,
  GripVertical,
  MoreVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { moveItem } from "../model/document";
import { followKeys } from "../model/item-keys";
import { schemaAt } from "../model/schema";
import { isWithin, pathKey, type Path } from "../model/types";
import { useDragAccessibility } from "../../sortable/use-drag-accessibility";
import { useProfileT } from "../i18n";
import { JsonModeButton, useJsonMode, type JsonMode } from "./json-mode";
import { TEXT_INPUTS } from "./first-input";
import { focusField } from "./focus-field";
import { useHasIssuesBelow, useResumeField, useTarget } from "./resume-form";
import { useRemoveEntry } from "./use-remove-entry";

let nextId = 0;
const newId = () => `item-${++nextId}`;

/** Lasting keys for the items of a list, whoever changes it: an open card stays open and a field keeps the focus. */
function useItemIds(items: readonly unknown[]): string[] {
  const [known, setKnown] = useState(() => ({ items, ids: items.map(newId) }));
  const same =
    known.items.length === items.length && items.every((item, index) => item === known.items[index]);
  if (same) return known.ids;
  const ids = followKeys(known.items, items, known.ids, newId);
  setKnown({ items, ids });
  return ids;
}

/** Long lists of cards start collapsed, so they are easy to reorder. */
const COLLAPSE_FROM = 4;

type ArrayEditorProps<T> = {
  /** Where the list lives in the resume; its limits come from the API schema. */
  path: Path;
  createItem: () => T;
  /** Fields of one item. */
  renderItem: (index: number) => ReactNode;
  addLabel: string;
  /**
   * Header of a card item: shown next to the controls, and while the card
   * is collapsed. Without it, items are compact rows (e.g. highlights).
   */
  itemTitle?: (item: T, index: number) => { title: string; subtitle?: string };
  /** Text shown when the list is empty. */
  emptyText?: string;
  /**
   * Indexes of the items to show, when the editor shows part of the list
   * (e.g. the projects of one work entry). Moves reorder these items among
   * their own places; `renderItem`, `itemActions` and `issuePaths` get the
   * index in the whole list. Default: every item.
   */
  indexes?: number[];
  /** Adds an item in place of appending `createItem()`, e.g. with links. */
  onAdd?: () => void;
  /** Extra buttons of an item, before its move and remove buttons. */
  itemActions?: (index: number) => ReactNode;
  /** Other places whose issues mark an item, besides the item itself. */
  issuePaths?: (index: number) => Path[];
};

export function ArrayEditor<T>({
  path,
  createItem,
  renderItem,
  addLabel,
  itemTitle,
  emptyText,
  indexes,
  onAdd,
  itemActions,
  issuePaths,
}: ArrayEditorProps<T>) {
  const { tr } = useProfileT();
  const field = useResumeField<T[]>(path);
  const all = field.value ?? [];
  const places = indexes ?? all.map((_, index) => index);
  const items = places.map((index) => all[index]);
  const ids = useItemIds(items);
  const maxItems = schemaAt(path)?.maxItems;
  const full = maxItems !== undefined && all.length >= maxItems;

  const { target } = useTarget();
  const isTarget = (place: number) => target && pathKey(target) === pathKey([...path, place]);
  const removeEntry = useRemoveEntry();

  // Cards of a long list start collapsed; a new card opens
  const collapseAll = () =>
    new Set(
      itemTitle && items.length >= COLLAPSE_FROM
        ? ids.filter((_, position) => !isTarget(places[position]))
        : [],
    );
  const [collapsed, setCollapsed] = useState<Set<string>>(collapseAll);
  const allCollapsed =
    items.length > 0 && ids.every((id) => collapsed.has(id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const accessibility = useDragAccessibility((id) => {
    const index = ids.indexOf(String(id));
    const item = items[index];
    const title = typeof item === "string" ? item : item && itemTitle?.(item, places[index]).title;
    return title || tr("profileEditor.array.untitled");
  });

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const reordered = moveItem(items, from, to);
    const next = [...all];
    places.forEach((place, position) => {
      next[place] = reordered[position];
    });
    field.set(next);
  };

  const remove = (position: number) => removeEntry({ path }, places[position]);

  const add = () => {
    if (full) return;
    if (onAdd) onAdd();
    else field.set([...all, createItem()]);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(
      ids.indexOf(String(active.id)),
      ids.indexOf(String(over.id)),
    );
  };

  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Stack gap="xs">
      {itemTitle && items.length > 1 && (
        <Group justify="flex-end" mb={-4}>
          <Button
            variant="subtle"
            color="gray"
            size="compact-xs"
            onClick={() =>
              setCollapsed(allCollapsed ? new Set() : new Set(ids))
            }
          >
            {allCollapsed
              ? tr("profileEditor.array.expandAll")
              : tr("profileEditor.array.collapseAll")}
          </Button>
        </Group>
      )}
      {items.length === 0 && emptyText && (
        <Text size="sm" c="dimmed">
          {emptyText}
        </Text>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={accessibility}
      >
        <SortableContext
          items={ids}
          strategy={verticalListSortingStrategy}
        >
          <Stack gap={itemTitle ? "sm" : 6}>
            {items.map((item, index) => {
              const id = ids[index];
              const place = places[index];
              const heading = itemTitle?.(item, place);
              return (
                <SortableItem
                  key={id}
                  id={id}
                  path={[...path, place]}
                  issuePaths={issuePaths?.(place)}
                  actions={itemActions?.(place)}
                  index={index}
                  count={items.length}
                  heading={heading}
                  untitled={tr("profileEditor.array.untitled")}
                  collapsed={collapsed.has(id)}
                  onToggle={() => toggle(id)}
                  onMove={(to) => move(index, to)}
                  onRemove={() => remove(index)}
                >
                  {renderItem(place)}
                </SortableItem>
              );
            })}
          </Stack>
        </SortableContext>
      </DndContext>

      <Group justify="space-between" gap="xs">
        <Button
          variant="light"
          size="xs"
          leftSection={<Plus size={14} />}
          onClick={add}
          disabled={full}
        >
          {addLabel}
        </Button>
        {maxItems !== undefined && all.length > 0 && (!indexes || full) && (
          <Text size="xs" c={full ? "orange" : "dimmed"}>
            {all.length} / {maxItems}
          </Text>
        )}
      </Group>
    </Stack>
  );
}

type SortableItemProps = {
  id: string;
  path: Path;
  issuePaths?: Path[];
  actions?: ReactNode;
  index: number;
  count: number;
  heading?: { title: string; subtitle?: string };
  untitled: string;
  collapsed: boolean;
  onToggle: () => void;
  onMove: (to: number) => void;
  onRemove: () => void;
  children: ReactNode;
};

function SortableItem({
  id,
  path,
  issuePaths = [],
  actions,
  index,
  count,
  heading,
  untitled,
  collapsed,
  onToggle,
  onMove,
  onRemove,
  children,
}: SortableItemProps) {
  const { tr } = useProfileT();
  const hasIssues = useHasIssuesBelow(path, ...issuePaths);
  const json = useJsonMode(path);
  // A card with a JSON editor inside stays open, as closing it would lose the text
  const expanded = !collapsed || json.busy;
  const openJson = () => {
    if (collapsed) onToggle();
    json.open();
  };
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const card = useRef<HTMLDivElement>(null);
  const { target, onReached } = useTarget();
  /** Puts the cursor where it is wanted in this card. Its fields are there only when it has opened. */
  const reach = () => {
    if (!target) return;
    if (pathKey(target) !== pathKey(path)) {
      if (focusField(card.current, target)) onReached();
      return;
    }
    const input = card.current?.querySelector<HTMLElement>(TEXT_INPUTS);
    if (!input) return;
    // The first card is in sight already, with the title of its section
    if (index > 0) card.current?.scrollIntoView({ block: "start" });
    input.focus({ preventScroll: true });
    onReached();
  };
  const show = useRef(() => {});
  useEffect(() => {
    show.current = () => {
      if (!target || ![path, ...issuePaths].some((at) => isWithin(pathKey(target), at))) return;
      if (collapsed) onToggle();
      else reach();
    };
  });
  // Again when the JSON editor has made way for the fields
  useEffect(() => show.current(), [target, json.busy]);

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    position: "relative" as const,
  };

  const handle = (
    <ActionIcon
      ref={setActivatorNodeRef}
      variant="subtle"
      color="gray"
      size="sm"
      className="pointer-coarse:h-10 pointer-coarse:w-7"
      style={{ cursor: isDragging ? "grabbing" : "grab", touchAction: "none" }}
      aria-label={heading ? `${tr("profileEditor.array.drag")}: ${heading.title || untitled}` : tr("profileEditor.array.drag")}
      {...attributes}
      // "Sortable" in English otherwise; the instructions say it in the right language
      aria-roledescription={undefined}
      {...listeners}
    >
      <GripVertical size={16} />
    </ActionIcon>
  );

  const controls = (
    <Group gap={0} wrap="nowrap" className="shrink-0">
      {/* Moving a card to another list would lose the text of its JSON editor */}
      {!json.busy && actions}
      {heading && (
        <Box visibleFrom="sm">
          <JsonModeButton mode={{ ...json, open: openJson }} />
        </Box>
      )}
      <ItemControls
        json={heading && { ...json, open: openJson }}
        index={index}
        count={count}
        onMove={onMove}
        onRemove={onRemove}
      />
    </Group>
  );

  if (!heading) {
    // A compact row: the handle, the field, the controls
    return (
      <Group
        ref={setNodeRef}
        style={style}
        gap={6}
        wrap="nowrap"
        align="flex-start"
        className={isDragging ? "shadow-lg" : undefined}
      >
        <div style={{ paddingTop: 6 }}>{handle}</div>
        <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
        <div style={{ paddingTop: 4 }}>{controls}</div>
      </Group>
    );
  }

  return (
    <Paper
      ref={(node) => {
        setNodeRef(node);
        card.current = node;
      }}
      // Clear of the toolbar, which sticks to the top and has two rows on phones
      className="scroll-mt-40 lg:scroll-mt-28"
      style={style}
      withBorder
      radius="md"
      shadow={isDragging ? "lg" : undefined}
      bd={hasIssues ? "1px solid var(--mantine-color-red-4)" : undefined}
    >
      <Group gap={6} wrap="nowrap" px="xs" py={6}>
        {handle}
        <UnstyledButton
          onClick={json.busy ? undefined : onToggle}
          style={{ flex: 1, minWidth: 0 }}
          aria-expanded={expanded}
        >
          <Group gap={6} wrap="nowrap">
            {!expanded ? (
              <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDown size={16} className="shrink-0 text-muted-foreground" />
            )}
            <div style={{ minWidth: 0 }}>
              <Text size="sm" fw={600} truncate>
                {heading.title || untitled}
              </Text>
              {heading.subtitle && (
                <Text size="xs" c="dimmed" truncate>
                  {heading.subtitle}
                </Text>
              )}
            </div>
            {hasIssues && (
              <Badge size="xs" color="red" variant="light" className="shrink-0">
                {tr("profileEditor.array.hasIssues")}
              </Badge>
            )}
          </Group>
        </UnstyledButton>
        {controls}
      </Group>
      <Collapse expanded={expanded} keepMounted={false} onTransitionEnd={reach}>
        <div className="border-t border-border/60 p-3">{json.render(children)}</div>
      </Collapse>
    </Paper>
  );
}

function ItemControls({
  json,
  index,
  count,
  onMove,
  onRemove,
}: {
  /** The JSON editor of a card; compact rows have none. */
  json?: JsonMode;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const { tr } = useProfileT();
  const first = index === 0;
  const last = index === count - 1;

  const button = (
    label: string,
    icon: ReactNode,
    onClick: () => void,
    disabled = false,
    color = "gray",
  ) => (
    <Tooltip label={label} openDelay={400} withArrow>
      <ActionIcon
        variant="subtle"
        color={color}
        size="sm"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className="data-disabled:bg-transparent data-disabled:opacity-30"
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  );

  const moves = [
    { label: tr("profileEditor.array.moveTop"), icon: ChevronsUp, to: 0, disabled: first },
    { label: tr("profileEditor.array.moveUp"), icon: ChevronUp, to: index - 1, disabled: first },
    { label: tr("profileEditor.array.moveDown"), icon: ChevronDown, to: index + 1, disabled: last },
    { label: tr("profileEditor.array.moveBottom"), icon: ChevronsDown, to: count - 1, disabled: last },
  ];
  const removeLabel = tr("profileEditor.array.remove");
  const menuLabel = tr("profileEditor.array.actions");

  return (
    <>
      {/* Wider screens: a button for each move */}
      <Group gap={0} wrap="nowrap" className="shrink-0" visibleFrom="sm">
        {moves.map(({ label, icon: Icon, to, disabled }) => (
          <Fragment key={label}>{button(label, <Icon size={15} />, () => onMove(to), disabled)}</Fragment>
        ))}
        {button(removeLabel, <Trash2 size={15} />, onRemove, false, "red")}
      </Group>
      {/* Phones: one menu, so the item's title and fields keep their width */}
      <Menu position="bottom-end" shadow="md" withinPortal>
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="md"
            aria-label={menuLabel}
            hiddenFrom="sm"
            className="pointer-coarse:size-10"
          >
            <MoreVertical size={16} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          {moves.map(({ label, icon: Icon, to, disabled }) => (
            <Menu.Item
              key={label}
              leftSection={<Icon size={14} />}
              onClick={() => onMove(to)}
              disabled={disabled}
            >
              {label}
            </Menu.Item>
          ))}
          {json?.offered && (
            <>
              <Menu.Divider />
              <Menu.Item
                leftSection={<CodeXml size={14} />}
                onClick={json.open}
                disabled={json.busy || json.loading}
              >
                {tr("profileEditor.json.edit")}
              </Menu.Item>
            </>
          )}
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onRemove}>
            {removeLabel}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  );
}
