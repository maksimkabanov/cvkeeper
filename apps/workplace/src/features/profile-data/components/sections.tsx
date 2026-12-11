import { Fragment } from "react";
import { SimpleGrid, Stack, Text, Title } from "@mantine/core";
import {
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
import type { JsonResume, Path } from "../model/types";
import { useProfileT } from "../i18n";
import { ArrayEditor } from "./array-editor";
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

function Field({ section, base, def }: { section: string; base: Path; def: FieldDef }) {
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
      return <TextField {...props} />;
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
function ItemFields({ section, base, fields }: { section: string; base: Path; fields: FieldDef[] }) {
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
          <Field key={group[0].key} section={section} base={base} def={group[0]} />
        ) : (
          <SimpleGrid key={group[0].key} cols={{ base: 1, sm: 2 }} spacing="sm" verticalSpacing="sm">
            {group.map((def) => (
              <Field key={def.key} section={section} base={base} def={def} />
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
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  return section ? <ListSectionForm key={id} section={section} /> : null;
}
