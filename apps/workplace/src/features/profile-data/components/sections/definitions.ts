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
import type { FieldDef } from "../../model/field-rows";
import type { JsonResume } from "../../model/types";

/** Sections that are lists of items. */
export type ListSectionId = Exclude<keyof JsonResume, "$schema" | "basics" | "meta">;
export type SectionId = "basics" | ListSectionId;

export type Item = Record<string, unknown>;
export const str = (value: unknown) => (typeof value === "string" ? value : "");
export const join = (parts: unknown[], separator = " · ") =>
  parts.map(str).filter(Boolean).join(separator);

export type ListSection = {
  id: ListSectionId;
  icon: LucideIcon;
  fields: FieldDef[];
  /** Its entries take a line each: on the page they are edited all together. */
  short?: true;
  heading: (item: Item, present: string) => { title: string; subtitle?: string };
};

export const period = (item: Item, present: string, start = "startDate", end = "endDate") => {
  const from = str(item[start]);
  const to = str(item[end]);
  if (!from && !to) return "";
  return `${from || "…"} — ${to || present}`;
};

export const IMAGE_FIELD: FieldDef = { key: "image", kind: "image" };
export const COUNTRY_FIELD: FieldDef = { key: "countryCode", kind: "country" };

export const BASICS_FIELDS: FieldDef[] = [
  { key: "name", kind: "text" },
  { key: "label", kind: "text" },
  { key: "email", kind: "text" },
  { key: "phone", kind: "text" },
  { key: "url", kind: "text", full: true },
  { key: "summary", kind: "long" },
];

export const LOCATION_FIELDS: FieldDef[] = [
  { key: "city", kind: "text" },
  { key: "region", kind: "text" },
  { key: "postalCode", kind: "text" },
  { key: "address", kind: "long" },
];

export const PROFILE_FIELDS: FieldDef[] = [
  { key: "network", kind: "text" },
  { key: "username", kind: "text" },
  { key: "url", kind: "text", full: true },
];

/**
 * Sections that are lists, in the order the editor leads through them: what every resume needs comes first.
 * Where the page shows them is up to its template.
 */
export const LIST_SECTIONS: ListSection[] = [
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
    id: "skills",
    icon: Wrench,
    fields: [
      { key: "name", kind: "text" },
      { key: "level", kind: "text" },
      { key: "keywords", kind: "tags" },
    ],
    heading: (item) => ({
      title: join([item.name, item.level]),
      subtitle: Array.isArray(item.keywords)
        ? item.keywords.map(str).filter(Boolean).join(", ")
        : undefined,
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
    id: "languages",
    icon: Languages,
    short: true,
    fields: [
      { key: "language", kind: "text" },
      { key: "fluency", kind: "text" },
    ],
    heading: (item) => ({ title: join([item.language, item.fluency]) }),
  },
  {
    id: "certificates",
    icon: BadgeCheck,
    short: true,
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
    short: true,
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

export const sectionOf = (id: ListSectionId) => {
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  if (!section) throw new Error(`Unknown section ${id}`);
  return section;
};

/** Fields of a project done at a work entry: its company is the entry. */
export const WORK_PROJECT_FIELDS = sectionOf("projects").fields.filter((def) => def.key !== "entity");
