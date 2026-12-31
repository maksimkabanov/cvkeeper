import { getAt, setAt } from "../../profile-data/model/document";
import { schemaAt } from "../../profile-data/model/schema";
import type { JsonResume, Path } from "../../profile-data/model/types";
import { entryNameOf, type Requirement } from "./edits";

const LISTS = [
  ["work", "highlights"],
  ["projects", "highlights"],
  ["skills", "keywords"],
] as const;

/** Where a person may say that they have what the vacancy asks for. */
export type Place = {
  /** Known by what the entry says too: after a later save its number may be of another one. */
  key: string;
  section: (typeof LISTS)[number][0];
  /** The list that gets the text: a highlight of a job or a project, a keyword of a skill. */
  path: Path;
  label: string;
  maxLength?: number;
};

/** What a person says about a requirement the profile does not show. */
export type Answer = {
  /** `Place.key`; "" until one is chosen. */
  place: string;
  text: string;
  /** Skills taken with one click; `text` names them all. */
  keywords?: string[];
  /** Goes into the profile when it is saved; otherwise its form is open. */
  added: boolean;
};
/** By the id of the requirement. */
export type Answers = Readonly<Record<string, Answer>>;

const textsAt = (content: JsonResume, path: Path): unknown[] => {
  const list = getAt(content, path);
  return Array.isArray(list) ? list : [];
};

/** The entries with a name and with room for one more text. */
export function placesOf(content: JsonResume): Place[] {
  return LISTS.flatMap(([section, list]) => {
    const entries = getAt(content, [section]);
    if (!Array.isArray(entries)) return [];
    return entries.flatMap((entry: Record<string, unknown> | null, index): Place[] => {
      const path: Path = [section, index, list];
      const position = section === "work" ? entry?.position : undefined;
      const label = [...new Set([entryNameOf(content, path), position])]
        .filter((part) => typeof part === "string" && part.trim())
        .join(" · ");
      const room = schemaAt(path)?.maxItems ?? Infinity;
      if (!label || textsAt(content, path).length >= room) return [];
      const key = JSON.stringify([section, index, label, entry?.id, entry?.startDate]);
      return [{ key, section, path, label, maxLength: schemaAt([...path, 0])?.maxLength }];
    });
  });
}

/** What one click adds: the skills almost anyone in the profession has, in their group. */
export function commonAnswer(places: readonly Place[], { common }: Pick<Requirement, "common">): Answer | undefined {
  const place = common && places.find(({ path }) => `/${path.join("/")}` === common.path);
  return place && { place: place.key, text: common.keywords.join(", "), keywords: common.keywords, added: true };
}

/** The place of an answer; none when it is not chosen or no longer there. */
export const placeOf = (places: readonly Place[], answer: Answer): Place | undefined =>
  places.find(({ key }) => key === answer.place);

const itemsOf = ({ keywords, text }: Answer): string[] => keywords ?? [text.trim()];

/** Whether an answer can be added: a text that fits its place. */
export function isComplete(places: readonly Place[], answer: Answer): boolean {
  const place = placeOf(places, answer);
  return (
    place !== undefined &&
    itemsOf(answer).every(({ length }) => length > 0 && length <= (place.maxLength ?? Infinity))
  );
}

/** Whether saving would leave out something that was typed. */
export const hasOpenAnswer = (content: JsonResume, answers: Answers): boolean => {
  const places = placesOf(content);
  return Object.values(answers).some(
    (answer) => answer.text.trim() !== "" && !(answer.added && isComplete(places, answer)),
  );
};

/** The profile with the answers of the person, in their own words. */
export function applyAnswers(content: JsonResume, answers: Answers): { content: JsonResume; count: number } {
  // Where the person chose them, before any of them is added
  const places = placesOf(content);
  let result = content;
  let count = 0;
  for (const answer of Object.values(answers)) {
    const place = placeOf(places, answer);
    if (!answer.added || !place || !isComplete(places, answer)) continue;
    for (const text of itemsOf(answer)) {
      const list = textsAt(result, place.path);
      const known = list.some((item) => typeof item === "string" && item.trim().toLowerCase() === text.toLowerCase());
      // Two requirements may be met by the same words
      if (!known) result = setAt(result, place.path, [...list, text]);
    }
    count += 1;
  }
  return { content: result, count };
}
