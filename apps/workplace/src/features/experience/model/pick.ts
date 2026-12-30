import { sameJson } from "../../profile-data/model/document";
import { linkProjects, newWorkId } from "../../profile-data/model/employer-projects";
import { schemaAt } from "../../profile-data/model/schema";
import type { JsonResume, Path } from "../../profile-data/model/types";
import { withSkills } from "../../skills/pick";
import { EXPERIENCE_SECTIONS, experienceOf, type ExperienceSection } from "./sections";

/**
 * Takes entries from one document into another, by hand: from profiles into the history of the person, and from the
 * history into a resume. An entry both have is known by what it is of, so only what is missing in it is offered.
 */

type Entry = Record<string, unknown>;

/** What tells an entry from others: two of one name are apart when they began at different times. */
const IDENTITY: Record<ExperienceSection, { name: string; date?: string }> = {
  work: { name: "name", date: "startDate" },
  education: { name: "institution", date: "startDate" },
  projects: { name: "name" },
  languages: { name: "language" },
  certificates: { name: "name", date: "date" },
  awards: { name: "title", date: "date" },
  volunteer: { name: "organization", date: "startDate" },
  publications: { name: "name" },
  interests: { name: "name" },
  references: { name: "name" },
};

/** A part of an entry that is chosen on its own. */
export type Part =
  | { key: string; kind: "point"; text: string }
  | { key: string; kind: "technologies"; names: string[] };

export type Offer = {
  key: string;
  section: ExperienceSection;
  item: Entry;
  /** The entry is there already, and only these parts of it are not. */
  held: boolean;
  parts: Part[];
};

/** The keys of the chosen parts, by the key of the entry. */
export type Picked = Readonly<Record<string, readonly string[]>>;

/** How many items the list at this path takes. */
type Room = (path: Path) => number;
const roomOfApi: Room = (path) => schemaAt(path)?.maxItems ?? Infinity;

const TECHNOLOGIES = "technologies";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const texts = (value: unknown) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const entriesOf = (content: JsonResume, section: ExperienceSection) => (content[section] ?? []) as Entry[];

/** Case, spaces and the mark at the end make no difference. */
const plain = (value: unknown) => text(value).toLocaleLowerCase().replace(/\s+/g, " ").replace(/[.;,]+$/, "");

/** `2020` and `2020-03` may be the same date, and so may a date that is not given. */
const sameDate = (a: string, b: string) => a.startsWith(b) || b.startsWith(a);

const withoutLinks = (entry: Entry): Entry => ({ ...entry, id: undefined, workId: undefined });

/** For each entry of the source, the index of the same one in the other document; none is the same as two. */
function matchesOf(source: JsonResume, into: JsonResume, section: ExperienceSection): (number | undefined)[] {
  const { name, date } = IDENTITY[section];
  const theirs = entriesOf(into, section);
  const used = new Set<number>();
  const take = (index: number) => {
    if (index < 0) return undefined;
    used.add(index);
    return index;
  };
  return entriesOf(source, section).map((entry) => {
    const find = (isSame: (other: Entry) => boolean) =>
      theirs.findIndex((other, index) => !used.has(index) && isSame(other));
    const key = plain(entry[name]);
    if (!key) return take(find((other) => sameJson(withoutLinks(other), withoutLinks(entry))));
    const named = (other: Entry) => plain(other[name]) === key;
    if (!date) return take(find(named));
    const start = text(entry[date]);
    const exact = find((other) => named(other) && text(other[date]) === start);
    return take(exact >= 0 ? exact : find((other) => named(other) && sameDate(text(other[date]), start)));
  });
}

/** What the source has and the other document lacks. */
export function offersOf(source: JsonResume, into: JsonResume): Offer[] {
  return EXPERIENCE_SECTIONS.flatMap((section) => {
    const matches = matchesOf(source, into, section);
    return entriesOf(source, section).flatMap((item, index): Offer[] => {
      const match = matches[index];
      const there = match === undefined ? undefined : entriesOf(into, section)[match];
      const known = new Set(texts(there?.highlights).map(plain));
      const parts: Part[] = texts(item.highlights).flatMap((point, at) =>
        known.has(plain(point)) ? [] : [{ key: String(at), kind: "point" as const, text: point }],
      );
      if (there) {
        const names = texts(there.keywords);
        const missing = withSkills(names, texts(item.keywords), Infinity).slice(names.length);
        if (missing.length > 0) parts.push({ key: TECHNOLOGIES, kind: "technologies", names: missing });
        if (parts.length === 0) return [];
      }
      return [{ key: `${section}/${index}`, section, item, held: there !== undefined, parts }];
    });
  });
}

const allOf = ({ key, parts }: Offer) => [key, parts.map((part) => part.key)] as const;

/** Every entry that is new, whole. What is missing in the others mostly says the same in other words. */
export const newOnly = (offers: Offer[]): Picked =>
  Object.fromEntries(offers.filter(({ held }) => !held).map(allOf));

/** Where an entry goes among its kind: by its date, in the order these have, else after them. */
function placeOf(items: Entry[], entry: Entry, date: string | undefined, isKin: (other: Entry) => boolean): number {
  const kin = items.flatMap((other, index) => (isKin(other) ? [index] : []));
  const start = date && text(entry[date]);
  if (date && start) {
    const dated = kin.filter((index) => text(items[index][date]));
    const dates = dated.map((index) => text(items[index][date]));
    const oldestFirst = dates.length > 1 && dates[0] < dates[dates.length - 1];
    const before = dates.findIndex((other) => (oldestFirst ? other > start : other < start));
    if (before >= 0) return dated[before];
  }
  return kin.length > 0 ? kin[kin.length - 1] + 1 : items.length;
}

/**
 * Copies what was chosen among `offersOf(source, into)`. `left` counts what found no room, as the api limits every list.
 * A project comes with its job, or becomes one of the person's own when that job is not there.
 */
export function addPicked(
  into: JsonResume,
  source: JsonResume,
  picked: Picked,
  room: Room = roomOfApi,
): { content: JsonResume; left: number } {
  const from = linkProjects(source).content;
  const target = linkProjects(into).content;
  const offers = offersOf(from, target);
  let left = 0;
  const content: Record<string, unknown> = { ...target };

  /** The jobs of the source by their id: the ids they have in the target. */
  const jobs = new Map<unknown, unknown>();
  matchesOf(from, target, "work").forEach((match, index) => {
    if (match !== undefined) jobs.set(from.work?.[index].id, target.work?.[match].id);
  });
  const usedIds = new Set<unknown>(target.work?.map(({ id }) => id));

  for (const section of EXPERIENCE_SECTIONS) {
    const chosen = offers.filter((offer) => offer.section === section && picked[offer.key]);
    if (chosen.length === 0) continue;
    const items = [...entriesOf(target, section)];
    const matches = matchesOf(from, target, section);
    const keysOf = ({ key }: Offer) => new Set(picked[key]);

    // First what goes into the entries that are there, while their places are the same
    for (const offer of chosen.filter(({ held }) => held)) {
      const at = matches[Number(offer.key.split("/")[1])]!;
      const entry = { ...items[at] };
      for (const part of offer.parts.filter(({ key }) => keysOf(offer).has(key))) {
        const field = part.kind === "point" ? "highlights" : "keywords";
        const now = Array.isArray(entry[field]) ? (entry[field] as unknown[]) : [];
        const added = part.kind === "point" ? [part.text] : part.names;
        const fits = added.slice(0, Math.max(room([section, 0, field]) - now.length, 0));
        if (fits.length < added.length) left += 1;
        if (fits.length > 0) entry[field] = [...now, ...fits];
      }
      items[at] = entry;
    }

    for (const offer of chosen.filter(({ held }) => !held)) {
      if (items.length >= room([section])) {
        left += 1;
        continue;
      }
      const entry = { ...offer.item };
      if (texts(entry.highlights).length > 0) {
        const points = offer.parts.flatMap((part) =>
          part.kind === "point" && keysOf(offer).has(part.key) ? [part.text] : [],
        );
        if (points.length > 0) entry.highlights = points;
        else delete entry.highlights;
      }
      if (section === "work") {
        const id = usedIds.has(entry.id) ? newWorkId() : entry.id;
        jobs.set(entry.id, id);
        usedIds.add(id);
        entry.id = id;
      }
      if (section === "projects" && entry.workId !== undefined) {
        const workId = jobs.get(entry.workId);
        if (workId === undefined) delete entry.workId;
        else entry.workId = workId;
      }
      const isKin = (other: Entry) => section !== "projects" || other.workId === entry.workId;
      const date = section === "projects" ? "startDate" : IDENTITY[section].date;
      items.splice(placeOf(items, entry, date, isKin), 0, entry);
    }
    content[section] = items;
  }
  // A project takes the name its company has here
  return { content: linkProjects(content as JsonResume).content, left };
}

/** All that several profiles tell of, each thing once. */
export const mergeExperience = (profiles: readonly JsonResume[]): JsonResume =>
  profiles.map(experienceOf).reduce<JsonResume>(
    (merged, next) =>
      addPicked(merged, next, Object.fromEntries(offersOf(next, merged).map(allOf)), () => Infinity).content,
    {},
  );
