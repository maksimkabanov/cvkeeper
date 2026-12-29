import { describe, expect, it } from "vitest";
import { forVacancy } from "../../vacancies/model";
import { ASKS_FOR_LETTER, openedBy, opensLetter, shownOf, type LetterSummary, type Opened } from "./letter";

const item = (id: string, status: LetterSummary["status"]): LetterSummary => ({ id, status, createdAt: "2026-12-27T10:00:00.000Z" });
const [done, older, failed, running] = [item("a", "DONE"), item("b", "DONE"), item("f", "FAILED"), item("r", "RUNNING")];

describe("what the page of letters shows", () => {
  it.each<[string, LetterSummary[], Opened, ReturnType<typeof shownOf>]>([
    ["the form without letters", [], undefined, { step: "form", failed: undefined }],
    ["the last letter", [done, older], undefined, { step: "letter", id: "a" }],
    ["the one that was opened", [done, older], { id: "b" }, { step: "letter", id: "b" }],
    ["the last one after the opened one was deleted", [done], { id: "b" }, { step: "letter", id: "a" }],
    ["the form for one more", [done], "form", { step: "form", failed: undefined }],
    ["the wait before anything else", [running, done], { id: "a" }, { step: "waiting", job: running }],
    ["why the last request failed", [failed, done], undefined, { step: "form", failed }],
    ["an earlier letter after a failure", [failed, done], { id: "a" }, { step: "letter", id: "a" }],
  ])("%s", (_name, items, opened, shown) => {
    expect(shownOf(items, opened)).toEqual(shown);
  });
});

describe("what the page of letters opens with", () => {
  it.each<[string, unknown, Opened]>([
    ["nothing by its address alone", null, undefined],
    ["the form when a letter is asked for", ASKS_FOR_LETTER, "form"],
    ["the form for a kept vacancy", forVacancy("v1"), "form"],
    ["the letter chosen in the list of vacancies", opensLetter("b"), { id: "b" }],
    ["nothing by a state of another page", { letterId: 1, vacancyId: null }, undefined],
  ])("%s", (_name, state, opened) => {
    expect(openedBy(state)).toEqual(opened);
  });
});
