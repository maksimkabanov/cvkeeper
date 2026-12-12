import { Fragment } from "react";
import { ActionIcon, Button, Group, Menu, SimpleGrid, Stack, Text, Title, Tooltip } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
  ArrowRightLeft,
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  FolderGit2,
  GraduationCap,
  HandHeart,
  Heart,
  Languages,
  MessageSquareQuote,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  addWorkProject,
  moveProject,
  newWorkId,
  ownProjects,
  projectsOf,
  removeWork,
  renameWork,
} from "../model/employer-projects";
import type { JsonResume, Path } from "../model/types";
import { useProfileT } from "../i18n";
import { ArrayEditor } from "./array-editor";
import { useResumeDocument } from "./resume-form";
import {
  CountryField,
  DateField,
  ImageField,
  LongTextField,
  StringListField,
  TextField,
} from "./fields";
import { TagInput } from "./tag-input";

type Kind = "text" | "long" | "date" | "tags" | "list";
type FieldDef = { key: string; kind: Kind; full?: boolean };

/** Sections that are lists of items. */
export type ListSectionId = Exclude<keyof JsonResume, "$schema" | "basics" | "meta">;
export type SectionId = "basics" | ListSectionId;

type Item = Record<string, unknown>;
const str = (value: unknown) => (typeof value === "string" ? value : "");
const join = (parts: unknown[], separator = " · ") =>
  parts.map(str).filter(Boolean).join(separator);

type ListSection = {
  id: ListSectionId;
  icon: LucideIcon;
  fields: FieldDef[];
  heading: (item: Item, present: string) => { title: string; subtitle?: string };
};

const period = (item: Item, present: string, start = "startDate", end = "endDate") => {
  const from = str(item[start]);
  const to = str(item[end]);
  if (!from && !to) return "";
  return `${from || "…"} — ${to || present}`;
};

/**
 * Sections that are lists, in the order of the editor's menu: the ones
 * most resumes have first, as most resume templates print them.
 */
export const LIST_SECTIONS: ListSection[] = [
  {
    id: "skills",
    icon: Wrench,
    fields: [
      { key: "name", kind: "text", full: true },
      { key: "keywords", kind: "tags" },
    ],
    heading: (item) => ({
      title: str(item.name),
      subtitle: Array.isArray(item.keywords)
        ? item.keywords.map(str).filter(Boolean).join(", ")
        : undefined,
    }),
  },
  {
    id: "work",
    icon: Briefcase,
    fields: [
      { key: "position", kind: "text" },
      { key: "name", kind: "text" },
      { key: "description", kind: "text", full: true },
      { key: "location", kind: "text" },
      { key: "url", kind: "text" },
      { key: "startDate", kind: "date" },
      { key: "endDate", kind: "date" },
      { key: "summary", kind: "long" },
      { key: "highlights", kind: "list" },
      { key: "keywords", kind: "tags" },
    ],
    heading: (item, present) => ({
      title: join([item.position, item.name]),
      subtitle: period(item, present),
    }),
  },
  {
    id: "projects",
    icon: FolderGit2,
    fields: [
      { key: "name", kind: "text" },
      { key: "entity", kind: "text" },
      { key: "type", kind: "text" },
      { key: "url", kind: "text" },
      { key: "startDate", kind: "date" },
      { key: "endDate", kind: "date" },
      { key: "description", kind: "long" },
      { key: "highlights", kind: "list" },
      { key: "keywords", kind: "tags" },
      { key: "roles", kind: "tags" },
    ],
    heading: (item, present) => ({
      title: join([item.name, item.entity]),
      subtitle: period(item, present),
    }),
  },
  {
    id: "education",
    icon: GraduationCap,
    fields: [
      { key: "institution", kind: "text" },
      { key: "url", kind: "text" },
      { key: "area", kind: "text" },
      { key: "studyType", kind: "text" },
      { key: "startDate", kind: "date" },
      { key: "endDate", kind: "date" },
      { key: "score", kind: "text" },
      { key: "courses", kind: "tags" },
    ],
    heading: (item, present) => ({
      title: join([item.institution, join([item.studyType, item.area], ", ")]),
      subtitle: period(item, present),
    }),
  },
  {
    id: "languages",
    icon: Languages,
    fields: [
      { key: "language", kind: "text" },
      { key: "fluency", kind: "text" },
    ],
    heading: (item) => ({ title: join([item.language, item.fluency]) }),
  },
  {
    id: "certificates",
    icon: BadgeCheck,
    fields: [
      { key: "name", kind: "text" },
      { key: "issuer", kind: "text" },
      { key: "date", kind: "date" },
      { key: "url", kind: "text" },
    ],
    heading: (item) => ({
      title: join([item.name, item.issuer]),
      subtitle: str(item.date),
    }),
  },
  {
    id: "awards",
    icon: Award,
    fields: [
      { key: "title", kind: "text" },
      { key: "awarder", kind: "text" },
      { key: "date", kind: "date" },
      { key: "summary", kind: "long" },
    ],
    heading: (item) => ({
      title: join([item.title, item.awarder]),
      subtitle: str(item.date),
    }),
  },
  {
    id: "volunteer",
    icon: HandHeart,
    fields: [
      { key: "position", kind: "text" },
      { key: "organization", kind: "text" },
      { key: "url", kind: "text" },
      { key: "startDate", kind: "date" },
      { key: "endDate", kind: "date" },
      { key: "summary", kind: "long" },
      { key: "highlights", kind: "list" },
    ],
    heading: (item, present) => ({
      title: join([item.position, item.organization]),
      subtitle: period(item, present),
    }),
  },
  {
    id: "publications",
    icon: BookOpen,
    fields: [
      { key: "name", kind: "text" },
      { key: "publisher", kind: "text" },
      { key: "releaseDate", kind: "date" },
      { key: "url", kind: "text" },
      { key: "summary", kind: "long" },
    ],
    heading: (item) => ({
      title: join([item.name, item.publisher]),
      subtitle: str(item.releaseDate),
    }),
  },
  {
    id: "interests",
    icon: Heart,
    fields: [
      { key: "name", kind: "text", full: true },
      { key: "keywords", kind: "tags" },
    ],
    heading: (item) => ({ title: str(item.name) }),
  },
  {
    id: "references",
    icon: MessageSquareQuote,
    fields: [
      { key: "name", kind: "text", full: true },
      { key: "reference", kind: "long" },
    ],
    heading: (item) => ({ title: str(item.name) }),
  },
];

export const SECTION_ICONS: Record<SectionId, LucideIcon> = {
  basics: UserRound,
  ...Object.fromEntries(LIST_SECTIONS.map((section) => [section.id, section.icon])),
} as Record<SectionId, LucideIcon>;

export const SECTION_IDS: SectionId[] = ["basics", ...LIST_SECTIONS.map((s) => s.id)];

/** Label of a field: specific to the section if translated, else shared. */
function useFieldText() {
  const { tr } = useProfileT();
  return (section: string, key: string, kind: "label" | "placeholder" | "hint") => {
    const keys = [
      `profileEditor.sections.${section}.${kind}s.${key}`,
      ...(kind === "label" ? [`profileEditor.fields.${key}`] : []),
    ];
    const text = tr(keys, undefined, "");
    return text || undefined;
  };
}

/** Stores the value of a field another way than at its path, by field key. */
type FieldHandlers = Partial<Record<string, (value: string | undefined) => void>>;

function Field({
  section,
  base,
  def,
  onChange,
}: {
  section: string;
  base: Path;
  def: FieldDef;
  onChange?: (value: string | undefined) => void;
}) {
  const { tr } = useProfileT();
  const text = useFieldText();
  const path = [...base, def.key];
  const props = {
    path,
    label: text(section, def.key, "label") ?? def.key,
    placeholder: text(section, def.key, "placeholder"),
    description: text(section, def.key, "hint"),
  };

  switch (def.kind) {
    case "text":
      return <TextField {...props} onChange={onChange} />;
    case "date":
      return <DateField {...props} />;
    case "long":
      return <LongTextField {...props} />;
    case "tags":
      return <TagInput {...props} />;
    case "list":
      return <StringListField {...props} addLabel={tr("profileEditor.array.addLine")} />;
  }
}

const isFull = (def: FieldDef) => def.full || def.kind !== "text" && def.kind !== "date";

/** Fields of one item: short ones two per row, long ones on their own row. */
function ItemFields({
  section,
  base,
  fields,
  handlers = {},
}: {
  section: string;
  base: Path;
  fields: FieldDef[];
  handlers?: FieldHandlers;
}) {
  const groups: FieldDef[][] = [];
  for (const def of fields) {
    const last = groups[groups.length - 1];
    if (!isFull(def) && last && !isFull(last[0])) last.push(def);
    else groups.push([def]);
  }
  return (
    <Stack gap="sm">
      {groups.map((group) =>
        isFull(group[0]) ? (
          <Field
            key={group[0].key}
            section={section}
            base={base}
            def={group[0]}
            onChange={handlers[group[0].key]}
          />
        ) : (
          <SimpleGrid key={group[0].key} cols={{ base: 1, sm: 2 }} spacing="sm" verticalSpacing="sm">
            {group.map((def) => (
              <Field
                key={def.key}
                section={section}
                base={base}
                def={def}
                onChange={handlers[def.key]}
              />
            ))}
          </SimpleGrid>
        ),
      )}
    </Stack>
  );
}

function SectionHeader({ id }: { id: SectionId }) {
  const { tr } = useProfileT();
  return (
    <div>
      <Title order={3}>{tr(`profileEditor.sections.${id}.title`)}</Title>
      <Text size="sm" c="dimmed" mt={4}>
        {tr(`profileEditor.sections.${id}.description`)}
      </Text>
    </div>
  );
}

function ListSectionForm({ section }: { section: ListSection }) {
  const { tr } = useProfileT();
  return (
    <Stack gap="md">
      <SectionHeader id={section.id} />
      <ArrayEditor<Item>
        path={[section.id]}
        createItem={() => ({})}
        addLabel={tr(`profileEditor.sections.${section.id}.add`)}
        emptyText={tr(`profileEditor.sections.${section.id}.empty`)}
        itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
        renderItem={(index) => (
          <ItemFields section={section.id} base={[section.id, index]} fields={section.fields} />
        )}
      />
    </Stack>
  );
}

const sectionOf = (id: ListSectionId) => {
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  if (!section) throw new Error(`Unknown section ${id}`);
  return section;
};

/** Fields of a project done at a work entry: its company is the entry. */
const WORK_PROJECT_FIELDS = sectionOf("projects").fields.filter((def) => def.key !== "entity");

/** Moves a project to another work entry or to the user's own projects. */
function MoveProjectMenu({ index }: { index: number }) {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const current = content.projects?.[index]?.workId;
  const work = content.work ?? [];
  const targets = work.filter((item) => item.id && item.id !== current);
  if (targets.length === 0 && !current) return null;

  const label = tr("profileEditor.array.moveTo");
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <Tooltip label={label} openDelay={400} withArrow>
          <ActionIcon variant="subtle" color="gray" size="sm" aria-label={label}>
            <ArrowRightLeft size={15} />
          </ActionIcon>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{label}</Menu.Label>
        {targets.map((item) => (
          <Menu.Item
            key={item.id}
            leftSection={<Briefcase size={14} />}
            onClick={() => update((doc) => moveProject(doc, index, item.id))}
          >
            {join([item.name, item.position]) || tr("profileEditor.array.untitled")}
          </Menu.Item>
        ))}
        {current && (
          <Menu.Item
            leftSection={<FolderGit2 size={14} />}
            onClick={() => update((doc) => moveProject(doc, index, undefined))}
          >
            {tr("profileEditor.sections.projects.title")}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

/** Heading of a project card inside its work entry: no company again. */
const workProjectHeading = (item: Item, present: string) => ({
  title: str(item.name),
  subtitle: join([period(item, present), item.type]),
});

/** The projects of one work entry, inside its card. */
function WorkProjects({ workIndex }: { workIndex: number }) {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const workId = content.work?.[workIndex]?.id;
  if (!workId) return null;

  return (
    <Stack gap="xs" mt="lg">
      <div>
        <Title order={5}>{tr("profileEditor.sections.work.projects")}</Title>
        <Text size="xs" c="dimmed" mt={2}>
          {tr("profileEditor.sections.work.projectsHint")}
        </Text>
      </div>
      <ArrayEditor<Item>
        path={["projects"]}
        indexes={projectsOf(content, workId)}
        createItem={() => ({})}
        onAdd={() => update((doc) => addWorkProject(doc, workIndex).content)}
        addLabel={tr("profileEditor.sections.work.addProject")}
        itemTitle={(item) => workProjectHeading(item, tr("profileEditor.present"))}
        itemActions={(index) => <MoveProjectMenu index={index} />}
        renderItem={(index) => (
          <ItemFields section="projects" base={["projects", index]} fields={WORK_PROJECT_FIELDS} />
        )}
      />
    </Stack>
  );
}

/** Asks whether the projects of a work entry go with it or stay. */
function useRemoveWork() {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();

  return (index: number, forget: () => void) => {
    const remove = (withProjects: boolean) => {
      forget();
      update((doc) => removeWork(doc, index, withProjects));
    };
    const count = projectsOf(content, content.work?.[index]?.id).length;
    if (count === 0) return remove(false);

    const modalId = modals.open({
      title: tr("profileEditor.sections.work.removeTitle"),
      children: (
        <Stack gap="md">
          <Text size="sm">{tr("profileEditor.sections.work.removeText", { count })}</Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={() => modals.close(modalId)}>
              {tr("profiles.cancel")}
            </Button>
            <Button
              variant="light"
              onClick={() => {
                modals.close(modalId);
                remove(false);
              }}
            >
              {tr("profileEditor.sections.work.keepProjects")}
            </Button>
            <Button
              color="red"
              onClick={() => {
                modals.close(modalId);
                remove(true);
              }}
            >
              {tr("profileEditor.sections.work.removeWithProjects")}
            </Button>
          </Group>
        </Stack>
      ),
    });
  };
}

function WorkSectionForm() {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const removeWithPrompt = useRemoveWork();
  const section = sectionOf("work");

  return (
    <Stack gap="md">
      <SectionHeader id="work" />
      <ArrayEditor<Item>
        path={["work"]}
        createItem={() => ({ id: newWorkId() })}
        addLabel={tr("profileEditor.sections.work.add")}
        emptyText={tr("profileEditor.sections.work.empty")}
        itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
        onRemove={removeWithPrompt}
        issuePaths={(index) =>
          projectsOf(content, content.work?.[index]?.id).map((project) => ["projects", project])
        }
        renderItem={(index) => (
          <>
            <ItemFields
              section="work"
              base={["work", index]}
              fields={section.fields}
              handlers={{ name: (name) => update((doc) => renameWork(doc, index, name)) }}
            />
            <WorkProjects workIndex={index} />
          </>
        )}
      />
    </Stack>
  );
}

/** The user's own projects: those done at no work entry of the resume. */
function OwnProjectsForm() {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const section = sectionOf("projects");

  return (
    <Stack gap="md">
      <SectionHeader id="projects" />
      <ArrayEditor<Item>
        path={["projects"]}
        indexes={ownProjects(content)}
        createItem={() => ({})}
        addLabel={tr("profileEditor.sections.projects.add")}
        emptyText={tr("profileEditor.sections.projects.empty")}
        itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
        itemActions={(index) => <MoveProjectMenu index={index} />}
        renderItem={(index) => (
          <ItemFields section="projects" base={["projects", index]} fields={section.fields} />
        )}
      />
    </Stack>
  );
}

const BASICS_FIELDS: FieldDef[] = [
  { key: "name", kind: "text" },
  { key: "label", kind: "text" },
  { key: "email", kind: "text" },
  { key: "phone", kind: "text" },
  { key: "url", kind: "text", full: true },
  { key: "summary", kind: "long" },
];

const LOCATION_FIELDS: FieldDef[] = [
  { key: "city", kind: "text" },
  { key: "region", kind: "text" },
  { key: "postalCode", kind: "text" },
  { key: "address", kind: "long" },
];

const PROFILE_FIELDS: FieldDef[] = [
  { key: "network", kind: "text" },
  { key: "username", kind: "text" },
  { key: "url", kind: "text", full: true },
];

function BasicsForm() {
  const { tr } = useProfileT();
  const text = useFieldText();
  return (
    <Stack gap="lg">
      <SectionHeader id="basics" />
      <ImageField path={["basics", "image"]} label={tr("profileEditor.fields.image")} />
      <ItemFields section="basics" base={["basics"]} fields={BASICS_FIELDS} />

      <Stack gap="sm">
        <Title order={5}>{tr("profileEditor.sections.basics.location")}</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <CountryField
            path={["basics", "location", "countryCode"]}
            label={text("location", "countryCode", "label") ?? "countryCode"}
          />
          {LOCATION_FIELDS.slice(0, 3).map((def) => (
            <Fragment key={def.key}>
              <Field section="location" base={["basics", "location"]} def={def} />
            </Fragment>
          ))}
        </SimpleGrid>
        <Field section="location" base={["basics", "location"]} def={LOCATION_FIELDS[3]} />
      </Stack>

      <Stack gap="sm">
        <Title order={5}>{tr("profileEditor.sections.basics.profiles")}</Title>
        <ArrayEditor<Item>
          path={["basics", "profiles"]}
          createItem={() => ({})}
          addLabel={tr("profileEditor.sections.basics.addProfile")}
          itemTitle={(item) => ({ title: join([item.network, item.username]) })}
          renderItem={(index) => (
            <ItemFields
              section="profiles"
              base={["basics", "profiles", index]}
              fields={PROFILE_FIELDS}
            />
          )}
        />
      </Stack>
    </Stack>
  );
}

export function SectionForm({ id }: { id: SectionId }) {
  if (id === "basics") return <BasicsForm />;
  if (id === "work") return <WorkSectionForm />;
  if (id === "projects") return <OwnProjectsForm />;
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  return section ? <ListSectionForm key={id} section={section} /> : null;
}
