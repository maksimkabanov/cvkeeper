import { requestSchema } from "../../profile-data/model/schema";
import type { JsonResume } from "../../profile-data/model/types";
import { isComplete, placeOf, placesOf, type Answer, type Answers, type Place } from "./answers";
import type { Tailoring } from "./edits";

export type Wording = NonNullable<Tailoring["wording"]>;

/** More requirements than one request may answer keep the words of the person. */
const ANSWERS_MAX = requestSchema("WordAnswersDto").properties?.answers?.maxItems;

const pathOfEntry = ({ path: [section, index] }: Place) => `/${section}/${index}`;

/** What the model may word: a keyword of a skill needs no wording. */
export function answersToWord(
  content: JsonResume,
  answers: Answers,
): { requirementId: string; path: string; text: string }[] {
  const places = placesOf(content);
  const added = Object.entries(answers).flatMap(([requirementId, answer]) => {
    const place = placeOf(places, answer);
    if (!answer.added || !place || place.section === "skills" || !isComplete(places, answer)) return [];
    return [{ requirementId, path: pathOfEntry(place), text: answer.text }];
  });
  return added.slice(0, ANSWERS_MAX);
}

/**
 * The texts of the model as answers the person may take, by requirement. None once the profile
 * was saved since, as a path may be of another entry by now.
 */
export function wordedAnswers(content: JsonResume, wording: Wording | undefined, updatedAt: string): Answers {
  if (wording?.profileUpdatedAt !== updatedAt) return {};
  const places = placesOf(content);
  return Object.fromEntries(
    wording.texts.flatMap(({ requirementId, path, text }) => {
      const place = places.find((item) => item.section !== "skills" && pathOfEntry(item) === path);
      return place ? [[requirementId, { place: place.key, text, added: true }]] : [];
    }),
  );
}

/** Whether to show a text of the model: not over an open form, nor when the person chose another place since. */
export const isOffered = (worded: Answer | undefined, answer: Answer | undefined): worded is Answer =>
  worded !== undefined &&
  (answer === undefined || (answer.added && answer.place === worded.place && answer.text !== worded.text));
