import { cleanResume, sameJson } from "../profile-data/model/document";
import { linkProjects } from "../profile-data/model/employer-projects";
import type { JsonResume } from "../profile-data/model/types";

type Entry = Record<string, unknown>;

/** The sections in the order they are compared; the online profiles are a list inside of the basics. */
const LISTS = [
  "work",
  "projects",
  "skills",
  "education",
  "languages",
  "certificates",
  "awards",
  "volunteer",
  "publications",
  "interests",
  "references",
] as const;
type ListId = "profiles" | (typeof LISTS)[number];
export type DiffSectionId = "basics" | ListId;

export type FieldDiff = {
  /** As `placeKeys` takes it: `work.position`, `basics.location.city`. */
  path: string;
  /** What the company has, and what the employee proposes; empty when there is none. */
  before: string;
  after: string;
  /** What both started from, when the company has changed it since. */
  base?: string;
};

export type EntryDiff = {
  kind: "changed" | "added" | "removed";
  /** The entry as the employee has it, or as the company has the one they removed. */
  entry: Entry;
  /** Its place in `comparedResume` of the employee; none of a removed one. */
  index?: number;
  /** Of an added or removed one: all it holds. */
  fields: FieldDiff[];
  /** The company has added, removed or changed it since the employee started: accepting undoes that. */
  undoes: boolean;
};

export type SectionDiff = {
  id: DiffSectionId;
  entries: EntryDiff[];
  /** What both have stands in another order. */
  reordered: boolean;
};

/** What names an entry, and when it was. Position plays no part: people move entries. */
const KEYS: Record<ListId, { name: string; date?: string }> = {
  profiles: { name: "network" },
  work: { name: "name", date: "startDate" },
  projects: { name: "name", date: "startDate" },
  skills: { name: "name" },
  education: { name: "institution", date: "startDate" },
  languages: { name: "language" },
  certificates: { name: "name", date: "date" },
  awards: { name: "title", date: "date" },
  volunteer: { name: "organization", date: "startDate" },
  publications: { name: "name", date: "releaseDate" },
  interests: { name: "name" },
  references: { name: "name" },
};

/** Lists written as lines; the others are tags. */
const LINES = new Set(["highlights", "courses"]);

const keyOf = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim().toLocaleLowerCase() : undefined;

const without = (key: string, entry: Entry): Entry =>
  Object.fromEntries(Object.entries(entry).filter(([name]) => name !== key));

/** Pairs of indexes of the same entry in both lists: the surest signs first, each entry once. */
export function matchEntries(id: ListId, before: Entry[], after: Entry[]): [number, number][] {
  const { name, date } = KEYS[id];
  const both = (a: string | undefined, b: string | undefined) => a !== undefined && a === b;
  const sameName = (a: Entry, b: Entry) => both(keyOf(a[name]), keyOf(b[name]));
  const sameDate = (a: Entry, b: Entry) => date !== undefined && both(keyOf(a[date]), keyOf(b[date]));
  const signs: ((a: Entry, b: Entry) => boolean)[] = [
    (a, b) => sameJson(without("id", a), without("id", b)),
    (a, b) => sameName(a, b) && sameDate(a, b),
    (a, b) => both(keyOf(a.id), keyOf(b.id)),
    sameName,
    sameDate,
  ];
  const pairs: [number, number][] = [];
  const free = (index: number, side: 0 | 1) => !pairs.some((pair) => pair[side] === index);
  for (const sign of signs) {
    before.forEach((a, index) => {
      if (!free(index, 0)) return;
      const found = after.findIndex((b, other) => free(other, 1) && sign(a, b));
      if (found !== -1) pairs.push([index, found]);
    });
  }
  return pairs.sort(([a], [b]) => a - b);
}

const textOf = (key: string, value: unknown): string =>
  Array.isArray(value)
    ? value.filter((item) => typeof item === "string").join(LINES.has(key) ? "\n" : " · ")
    : value === undefined || value === null
      ? ""
      : String(value);

/** The texts of an entry by path; ids say nothing to a reader. */
function textsOf(prefix: string, entry: Entry | undefined): Map<string, string> {
  const texts = new Map<string, string>();
  for (const [key, value] of Object.entries(entry ?? {})) {
    if (key === "id" || key === "profiles") continue;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      for (const [path, text] of textsOf(`${prefix}.${key}`, value as Entry)) texts.set(path, text);
    } else {
      const text = textOf(key, value);
      if (text) texts.set(`${prefix}.${key}`, text);
    }
  }
  return texts;
}

function fieldsOf(prefix: string, before?: Entry, after?: Entry, base?: Entry): FieldDiff[] {
  const [a, b, c] = [before, after, base].map((entry) => textsOf(prefix, entry));
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((path) => {
      const field: FieldDiff = { path, before: a.get(path) ?? "", after: b.get(path) ?? "" };
      const start = c.get(path) ?? "";
      return base && start !== field.before ? { ...field, base: start } : field;
    })
    .filter((field) => field.before !== field.after);
}

/** The fields differ only because of the company: the employee has left them as they were. */
const undoes = ({ base, after }: FieldDiff) => base !== undefined && base === after;

const inOrder = (indexes: number[]) => indexes.every((index, at) => at === 0 || indexes[at - 1] < index);

type Lists = Record<ListId, Entry[]>;

/** The document as it is compared, without what is blank: `index` of a change counts the entries of this one. */
export const comparedResume = (content: unknown): JsonResume => linkProjects(cleanResume(content)).content;

function read(content: unknown): { basics: Entry; lists: Lists } {
  const resume = comparedResume(content);
  const lists = Object.fromEntries(LISTS.map((id) => [id, resume[id] ?? []])) as unknown as Lists;
  return {
    basics: { ...resume.basics },
    lists: { ...lists, profiles: (resume.basics?.profiles ?? []) as Entry[] },
  };
}

/**
 * Projects name the job they were done at by its id, which means nothing to a reader and may differ in two documents.
 * Here they get the company as `work` has it, and that of the same job in the company's version, so that a renamed job
 * is one change and not one of each project.
 */
function nameJobs(lists: Lists, original?: Lists): Lists {
  const pairs = original ? matchEntries("work", original.work, lists.work) : [];
  const projects = lists.projects.map(({ workId, ...project }) => {
    const index = lists.work.findIndex(({ id }) => id !== undefined && id === workId);
    if (index === -1) return project;
    const pair = pairs.find(([, own]) => own === index);
    const job = pair && original ? original.work[pair[0]] : lists.work[index];
    return { ...project, entity: [job.name, job.position].filter(Boolean).join(", ") };
  });
  return { ...lists, projects };
}

/**
 * What accepting the version of the employee changes in the one of the company. With `base`, the version the employee
 * started from, it also tells what the company has changed since and would lose.
 */
export function diffRevision(company: unknown, employee: unknown, base?: unknown): SectionDiff[] {
  const mine = read(company);
  const theirs = read(employee);
  const start = base === undefined ? undefined : read(base);
  const lists = nameJobs(mine.lists);
  const theirLists = nameJobs(theirs.lists, mine.lists);
  const startLists = start && nameJobs(start.lists, mine.lists);

  const basics = fieldsOf("basics", mine.basics, theirs.basics, start?.basics);
  const sections: SectionDiff[] = [
    {
      id: "basics",
      reordered: false,
      entries:
        basics.length > 0
          ? [{ kind: "changed", entry: theirs.basics, fields: basics, undoes: basics.some(undoes) }]
          : [],
    },
  ];
  for (const id of ["profiles", ...LISTS] as const) {
    const before = lists[id];
    const after = theirLists[id];
    const pairs = matchEntries(id, before, after);
    /** The entry of the base each side has, by its index there. */
    const ofBase = (entries: Entry[]) =>
      new Map(
        startLists ? matchEntries(id, startLists[id], entries).map(([from, to]) => [to, startLists[id][from]]) : [],
      );
    const baseOfMine = ofBase(before);
    const baseOfTheirs = ofBase(after);
    const entries: EntryDiff[] = [];
    after.forEach((entry, index) => {
      const pair = pairs.find(([, own]) => own === index);
      if (!pair) {
        const fields = fieldsOf(id, undefined, entry);
        entries.push({ kind: "added", entry, index, fields, undoes: baseOfTheirs.has(index) });
        return;
      }
      const started = baseOfMine.get(pair[0]) ?? baseOfTheirs.get(index);
      const fields = fieldsOf(id, before[pair[0]], entry, started);
      if (fields.length > 0) entries.push({ kind: "changed", entry, index, fields, undoes: fields.some(undoes) });
    });
    before.forEach((entry, index) => {
      if (pairs.some(([own]) => own === index)) return;
      const fields = fieldsOf(id, entry);
      // Not in the version the employee started from: the company has added it since
      entries.push({ kind: "removed", entry, fields, undoes: startLists !== undefined && !baseOfMine.has(index) });
    });
    const reordered = !inOrder(pairs.map(([, own]) => own));
    sections.push({ id, entries, reordered });
  }
  return sections.filter(({ entries, reordered }) => entries.length > 0 || reordered);
}

