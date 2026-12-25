import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { placesOf, type Answer } from "./answers";
import { answersToWord, isOffered, wordedAnswers, type Wording } from "./wording";

const CONTENT = {
  work: [{ name: "Globex" }, { name: "Initech" }],
  skills: [{ name: "Backend" }],
} as JsonResume;
const answer = (label: string, text = "ran kafka", added = true): Answer => ({
  place: placesOf(CONTENT).find((place) => place.label === label)!.key,
  text,
  added,
});
const WORDING = {
  status: "DONE",
  profileUpdatedAt: "v1",
  texts: [{ requirementId: "r1", path: "/work/1", text: "Ran Kafka" }],
} as Wording;

it("sends the added answers about jobs, not keywords nor what is being typed", () => {
  expect(
    answersToWord(CONTENT, {
      r1: answer("Initech"),
      r2: answer("Backend"),
      r3: answer("Globex", "typing", false),
    }),
  ).toEqual([{ requirementId: "r1", path: "/work/1", text: "ran kafka" }]);
});

it("offers texts for the version they were made for only", () => {
  expect(wordedAnswers(CONTENT, WORDING, "v1")).toEqual({ r1: answer("Initech", "Ran Kafka") });
  expect(wordedAnswers(CONTENT, WORDING, "v2")).toEqual({});
  expect(wordedAnswers(CONTENT, undefined, "v1")).toEqual({});
});

describe("isOffered", () => {
  const worded = answer("Initech", "Ran Kafka");
  it.each([
    { name: "beside the words of the person", current: answer("Initech"), offered: true },
    { name: "after a reload, which forgets the answers", current: undefined, offered: true },
    { name: "once it is taken", current: worded, offered: false },
    { name: "over an open form", current: answer("Initech", "ran", false), offered: false },
    { name: "when another place is chosen", current: answer("Globex"), offered: false },
  ])("$name: $offered", ({ current, offered }) => {
    expect(isOffered(worded, current)).toBe(offered);
  });
});
