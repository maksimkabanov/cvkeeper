import { useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Indicator,
  NavLink,
  Paper,
  Text,
  Tooltip,
} from "@mantine/core";
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Drawer } from "../../windows/windows";
import { useProfileT } from "../i18n";
import { canAdd, hasSection } from "../model/entries";
import { sectionItemCount } from "../model/employer-projects";
import type { JsonResume } from "../model/types";
import { SECTION_ICONS, SECTION_IDS, type SectionId } from "./sections";

type SectionMenuProps = {
  /** Those there are, in the order of the menu: all of a resume when not given. */
  sections?: readonly SectionId[];
  /** Over the sections that have entries. */
  heading?: string;
  content: JsonResume;
  section: SectionId;
  hasIssues: (id: SectionId) => boolean;
  /** Goes to a section of the resume. */
  onSelect: (id: SectionId) => void;
  /** Adds an entry to a section, or the section itself with its first entry. */
  onAdd: (id: SectionId) => void;
};

/** The sections the resume has, then those that can be added to it. */
function SectionMenu({
  sections = SECTION_IDS,
  heading: title,
  content,
  section,
  hasIssues,
  onSelect,
  onAdd,
  touch = false,
}: SectionMenuProps & {
  /** Rows as tall as a finger needs, with every button in sight. */
  touch?: boolean;
}) {
  const { tr } = useProfileT();
  const isPresent = (id: SectionId) =>
    id === "basics" || hasIssues(id) || hasSection(content, id, id === section);
  const present = sections.filter(isPresent);
  const absent = sections.filter((id) => !isPresent(id));
  const height = touch ? 48 : 38;

  const heading = (text: string) => (
    <Text size="xs" fw={600} c="dimmed" px="sm" pt={8} pb={2}>
      {text}
    </Text>
  );

  return (
    <div className="flex flex-col gap-1">
      {present.length > 0 && heading(title ?? tr("profileEditor.sectionNav.inResume"))}
      {present.map((id) => {
        const Icon = SECTION_ICONS[id];
        const count = id === "basics" ? 0 : sectionItemCount(content, id);
        const addLabel = tr(`profileEditor.sections.${id}.add`);
        return (
          <div key={id} className="group relative">
            <NavLink
              component="button"
              type="button"
              active={section === id}
              aria-current={section === id || undefined}
              onClick={() => onSelect(id)}
              label={tr(`profileEditor.sections.${id}.title`)}
              leftSection={
                <Indicator color="red" size={7} offset={2} disabled={!hasIssues(id)}>
                  <Icon size={16} />
                </Indicator>
              }
              rightSection={
                count > 0 && (
                  <Badge size="xs" variant="light" color="gray" circle>
                    {count}
                  </Badge>
                )
              }
              className="rounded-md"
              // The button to add lies over the right end of the row
              style={{ whiteSpace: "nowrap", height, paddingRight: id === "basics" ? 12 : height }}
            />
            {id !== "basics" && (
              <Tooltip label={addLabel} openDelay={300} withArrow>
                <ActionIcon
                  variant="subtle"
                  size={touch ? 44 : 28}
                  onClick={() => onAdd(id)}
                  disabled={!canAdd(content, { path: [id] })}
                  aria-label={addLabel}
                  className={`!absolute right-1 top-1/2 -translate-y-1/2 data-disabled:bg-transparent ${
                    touch
                      ? ""
                      : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                  }`}
                >
                  <Plus size={touch ? 20 : 16} />
                </ActionIcon>
              </Tooltip>
            )}
          </div>
        );
      })}
      {absent.length > 0 && heading(tr("profileEditor.sectionNav.add"))}
      {absent.map((id) => (
        <NavLink
          key={id}
          component="button"
          type="button"
          // Open, but with nothing in it yet
          active={section === id}
          onClick={() => onAdd(id)}
          label={tr(`profileEditor.sections.${id}.title`)}
          // Begins with the text in sight: that is what people say to voice control
          aria-label={`${tr(`profileEditor.sections.${id}.title`)}: ${tr(`profileEditor.sections.${id}.add`)}`}
          leftSection={<Plus size={16} />}
          disabled={!canAdd(content, { path: [id] })}
          c={section === id ? undefined : "dimmed"}
          className="rounded-md"
          style={{ whiteSpace: "nowrap", height }}
        />
      ))}
    </div>
  );
}

/** Navigation of the profile editor: a column on wide screens, a panel from the bottom on others. */
export function SectionNav({
  previous,
  next,
  ...menu
}: SectionMenuProps & { previous?: SectionId; next?: SectionId }) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const { section, onSelect, onAdd } = menu;
  const Icon = SECTION_ICONS[section];
  const title = (id: SectionId) => tr(`profileEditor.sections.${id}.title`);
  const closing = (act: (id: SectionId) => void) => (id: SectionId) => {
    setOpened(false);
    act(id);
  };

  return (
    <>
      <Group gap={6} wrap="nowrap" className="lg:hidden">
        <ActionIcon
          variant="default"
          size="input-md"
          onClick={() => previous && onSelect(previous)}
          disabled={!previous}
          aria-label={tr("profileEditor.sectionNav.previous")}
        >
          <ChevronLeft size={18} />
        </ActionIcon>
        <Button
          variant="default"
          size="md"
          fw={500}
          justify="space-between"
          leftSection={
            <Indicator color="red" size={7} offset={2} disabled={!menu.hasIssues(section)}>
              <Icon size={16} />
            </Indicator>
          }
          rightSection={<ChevronDown size={16} />}
          onClick={() => setOpened(true)}
          aria-haspopup="dialog"
          aria-label={`${tr("profileEditor.sectionNav.label")}: ${title(section)}`}
          className="min-w-0 flex-1"
          styles={{ label: { flex: 1 } }}
        >
          {title(section)}
        </Button>
        <ActionIcon
          variant="default"
          size="input-md"
          onClick={() => next && onSelect(next)}
          disabled={!next}
          aria-label={
            next
              ? tr("profileEditor.sectionNav.next", { section: title(next) })
              : tr("profileEditor.sectionNav.label")
          }
        >
          <ChevronRight size={18} />
        </ActionIcon>
      </Group>
      <Drawer
        opened={opened}
        onClose={() => setOpened(false)}
        position="bottom"
        title={tr("profileEditor.sectionNav.label")}
        // The focus goes to the fields of a new entry, not back to the button
        returnFocus={false}
        styles={{ content: { height: "auto", maxHeight: "80dvh" } }}
      >
        <SectionMenu {...menu} touch onSelect={closing(onSelect)} onAdd={closing(onAdd)} />
      </Drawer>

      <Paper
        withBorder
        radius="lg"
        p={6}
        className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto lg:block"
      >
        <SectionMenu {...menu} />
      </Paper>
    </>
  );
}
