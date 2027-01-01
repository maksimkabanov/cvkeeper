import type { PicksService } from "@repo/api-client";
import { linkProjects } from "../../profile-data/model/employer-projects";
import type { JsonResume } from "../../profile-data/model/types";
import { addPicked, type Offer, type Picked } from "./pick";
import { EXPERIENCE_SECTIONS, type ExperienceSection } from "./sections";

export type Picking = Awaited<ReturnType<typeof PicksService.picksControllerResult>>;
type Place = Picking["picks"][number];

/** Why something was picked. */
export type Note = Pick<Place, "requirementIds" | "reason">;

/** What was ticked for the person, and why: by the key of an offer, and `<key>/<key of the part>` for a point of it. */
export type Suggested = { picked: Picked; notes: ReadonlyMap<string, Note> };

const PLACE = /^\/([a-z]+)\/(\d+)(?:\/highlights\/(\d+))?$/;
const NAME_FIELDS = ["name", "institution", "organization", "language", "title"] as const;

export const partKey = (offer: string, part: string) => `${offer}/${part}`;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isNamed = ({ item }: Offer, name: string) => NAME_FIELDS.some((field) => text(item[field]) === name.trim());

/**
 * The places the api names, among the offers of the whole history. With `isSame` they are of this very version; else
 * each is known by its text, as entries may have moved, and what is no longer there is left out.
 */
export function suggestedOf(picks: readonly Place[], offers: readonly Offer[], isSame: boolean): Suggested {
  const picked: Record<string, string[]> = {};
  const notes = new Map<string, Note>();
  /** The offer each entry of the api is. */
  const found = new Map<string, Offer>();

  for (const { path, text: name, requirementIds, reason } of picks) {
    const [, section, index, point] = PLACE.exec(path) ?? [];
    if (!section || point !== undefined) continue;
    const at = offers.find(({ key }) => key === `${section}/${index}`);
    const offer =
      at && (isSame || isNamed(at, name))
        ? at
        : offers.find((other) => other.section === section && isNamed(other, name) && !picked[other.key]);
    if (!offer) continue;
    found.set(`${section}/${index}`, offer);
    picked[offer.key] = [];
    notes.set(offer.key, { requirementIds, reason });
  }
  for (const { path, text: said, requirementIds, reason } of picks) {
    const [, section, index, point] = PLACE.exec(path) ?? [];
    const offer = point === undefined ? undefined : found.get(`${section}/${index}`);
    if (!offer) continue;
    const highlights = Array.isArray(offer.item.highlights) ? offer.item.highlights : [];
    const wanted = isSame ? text(highlights[Number(point)]) : said.trim();
    const part = offer.parts.find((other) => other.kind === "point" && other.text === wanted);
    if (!part || picked[offer.key].includes(part.key)) continue;
    picked[offer.key].push(part.key);
    notes.set(partKey(offer.key, part.key), { requirementIds, reason });
  }
  return { picked, notes };
}

/** The requirements nothing that is ticked answers. */
export function unansweredOf<T extends { id: string }>(requirements: readonly T[], picked: Picked, { notes }: Suggested): T[] {
  const shown = new Set(
    Object.entries(picked)
      .flatMap(([key, parts]) => [key, ...parts.map((part) => partKey(key, part))])
      .flatMap((key) => notes.get(key)?.requirementIds ?? []),
  );
  return requirements.filter(({ id }) => !shown.has(id));
}

/** Months since the year 0. A year alone may be any of its months: the widest reading raises no false alarm. */
function monthOf(date: unknown, end: boolean): number | undefined {
  const [, year, month] = /^(\d{4})(?:-(\d{2}))?/.exec(text(date)) ?? [];
  if (!year) return undefined;
  return Number(year) * 12 + (month ? Number(month) - 1 : end ? 11 : 0);
}

const dateOf = (month: number) => `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;

/**
 * The jobs left out that leave a hole in the dates of the resume, by the key of the offer: its months from `from` to `to`
 * that no chosen job covers. What came before the first chosen job is no hole.
 */
export function gapsOf(
  offers: readonly Offer[],
  picked: Picked,
  today = new Date(),
): ReadonlyMap<string, { from: string; to: string }> {
  const now = today.getFullYear() * 12 + today.getMonth();
  const jobs = offers.flatMap(({ key, section, item }) => {
    const start = section === "work" ? monthOf(item.startDate, false) : undefined;
    return start === undefined ? [] : [{ key, start, end: Math.min(monthOf(item.endDate, true) ?? now, now) }];
  });
  const chosen = jobs.filter(({ key }) => picked[key]);
  const first = Math.min(...chosen.map(({ start }) => start));
  const gaps = new Map<string, { from: string; to: string }>();
  for (const { key, start, end } of jobs) {
    if (picked[key]) continue;
    const open: number[] = [];
    for (let month = chosen.length > 0 ? Math.max(start, first) : start; month <= end; month += 1) {
      if (!chosen.some((job) => job.start <= month && month <= job.end)) open.push(month);
    }
    if (open.length > 0) gaps.set(key, { from: dateOf(open[0]), to: dateOf(open[open.length - 1]) });
  }
  return gaps;
}

/** The resume without what it tells of experience: whose it is, its headline, summary and skills stay. */
function withoutExperience(content: JsonResume): JsonResume {
  const sections = new Set<string>(EXPERIENCE_SECTIONS satisfies ExperienceSection[]);
  return Object.fromEntries(Object.entries(content).filter(([section]) => !sections.has(section))) as JsonResume;
}

/** A new resume: the person as in `base`, and what was chosen of the history. */
export const resumeOf = (base: JsonResume, history: JsonResume, picked: Picked) =>
  addPicked(withoutExperience(linkProjects(base).content), history, picked);
