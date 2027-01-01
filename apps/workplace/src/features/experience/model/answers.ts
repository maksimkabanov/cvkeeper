import type { JsonResume } from "../../profile-data/model/types";
import { applyAnswers, placeOf, placesOf, type Answers } from "../../tailoring/model/answers";
import { addPicked, offersOf } from "./pick";

const SECTIONS = ["work", "projects"] as const;

/**
 * The jobs and projects of the resume with only the points the person has added under "I have this". Words about skills
 * are left out: the list of skills takes them from the saved resume by itself.
 */
function answeredOf(resume: JsonResume, answers: Answers): JsonResume {
  const places = placesOf(resume);
  const points = Object.values(answers).flatMap((answer) => {
    const place = placeOf(places, answer);
    // The same rules by which an answer gets into the resume
    const isTaken = place !== undefined && applyAnswers(resume, { answer }).count > 0;
    return isTaken ? [{ section: place.section, index: Number(place.path[1]), text: answer.text.trim() }] : [];
  });
  return Object.fromEntries(
    SECTIONS.map((section) => [
      section,
      // All of them, as a project is found with its job
      resume[section]?.map((entry, index) => ({
        ...entry,
        highlights: points.filter((point) => point.section === section && point.index === index).map(({ text }) => text),
      })),
    ]),
  );
}

/**
 * The history with what the person has just told about jobs and projects, so that the next vacancy does not ask again.
 * Undefined when there is nothing it lacks. An entry it does not have yet comes with these points.
 */
export function withAnswers(history: JsonResume, resume: JsonResume, answers: Answers): JsonResume | undefined {
  const source = answeredOf(resume, answers);
  // Only the points: what else the resume says of the entry may be said in other words there
  const picked = offersOf(source, history).flatMap(({ key, parts }) => {
    const points = parts.filter(({ kind }) => kind === "point").map((part) => part.key);
    return points.length === 0 ? [] : [[key, points] as const];
  });
  return picked.length > 0 ? addPicked(history, source, Object.fromEntries(picked)).content : undefined;
}
