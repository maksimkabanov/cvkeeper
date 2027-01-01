import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { gapsOf, resumeOf, suggestedOf, unansweredOf } from "./for-vacancy";
import { offersOf } from "./pick";

const job = (name: string, startDate: string, endDate: string | undefined, highlights: string[] = []) => ({
  id: name,
  name,
  position: "Developer",
  startDate,
  endDate,
  highlights,
});
const HISTORY: JsonResume = {
  work: [
    job("Now Ltd", "2023-05", undefined, ["Led a team", "Moved to Go"]),
    job("Middle Ltd", "2020-02", "2023-04", ["Built an API"]),
    job("First Ltd", "2016", "2020-01"),
  ],
  education: [{ institution: "University" }],
  references: [{ name: "A friend" }],
};
const place = (path: string, text: string, requirementIds: string[] = []) => ({ path, text, requirementIds, reason: "" });
const PICKS = [
  place("/work/0", "Now Ltd"),
  place("/work/0/highlights/1", "Moved to Go", ["r1"]),
  place("/work/1", "Middle Ltd", ["r2"]),
];

describe("suggestedOf", () => {
  it("ticks only what was picked", () => {
    expect(suggestedOf(PICKS, offersOf(HISTORY, {}), true).picked).toEqual({ "work/0": ["1"], "work/1": [] });
  });

  it("finds the same texts when entries and points have moved since", () => {
    const moved: JsonResume = {
      work: [job("New Ltd", "2026-01", undefined, ["Other"]), job("Now Ltd", "2023-05", "2025-12", ["Moved to Go", "Led a team"])],
    };
    const { picked, notes } = suggestedOf(PICKS, offersOf(moved, {}), false);
    // The job that is gone is left out, and the one in its old place is not taken for it
    expect(picked).toEqual({ "work/1": ["0"] });
    expect(notes.get("work/1/0")?.requirementIds).toEqual(["r1"]);
  });

  it("leaves out a point that was rewritten since, not its job", () => {
    const rewritten: JsonResume = { work: [job("Now Ltd", "2023-05", undefined, ["Led a team", "Wrote Rust"])] };
    expect(suggestedOf(PICKS, offersOf(rewritten, {}), false).picked).toEqual({ "work/0": [] });
  });
});

it("names the requirements that lose their answer with a tick", () => {
  const requirements = [{ id: "r1" }, { id: "r2" }, { id: "r3" }];
  const suggested = suggestedOf(PICKS, offersOf(HISTORY, {}), true);
  const ids = (picked: typeof suggested.picked) => unansweredOf(requirements, picked, suggested).map(({ id }) => id);
  expect(ids(suggested.picked)).toEqual(["r3"]);
  expect(ids({ "work/0": [], "work/1": [] })).toEqual(["r1", "r3"]);
});

describe("gapsOf", () => {
  const TODAY = new Date("2027-01-15T12:00:00");
  const gaps = (content: JsonResume, chosen: string[]) =>
    Object.fromEntries(gapsOf(offersOf(content, {}), Object.fromEntries(chosen.map((key) => [key, []])), TODAY));

  it.each<[string, string[], Record<string, { from: string; to: string }>]>([
    ["all jobs are there", ["work/0", "work/1", "work/2"], {}],
    ["the oldest is left out", ["work/0", "work/1"], {}],
    ["one between two is left out", ["work/0", "work/2"], { "work/1": { from: "2020-02", to: "2023-04" } }],
    ["the present one is left out", ["work/1"], { "work/0": { from: "2023-05", to: "2027-01" } }],
  ])("when %s", (_name, chosen, expected) => {
    expect(gaps(HISTORY, chosen)).toEqual(expected);
  });

  it("sees no gap where another chosen job covers the dates, nor inside a year given without a month", () => {
    const aside: JsonResume = { work: [job("Main", "2018", "2020"), job("Aside", "2019-03", "2019-09"), job("Next", "2021-01", undefined)] };
    expect(gaps(aside, ["work/0", "work/2"])).toEqual({});
  });

  it("tells when no job is left", () => {
    expect(Object.keys(gaps(HISTORY, ["education/0"]))).toEqual(["work/0", "work/1", "work/2"]);
  });
});

it("makes a resume of the person in the base and only what was chosen", () => {
  const base: JsonResume = {
    basics: { name: "Ada", label: "Engineer" },
    skills: [{ name: "Web" }],
    work: [job("Now Ltd", "2023-05", undefined, ["An old wording"])],
    projects: [{ name: "Old" }],
  };
  const { content, left } = resumeOf(base, HISTORY, { "work/0": ["1"], "education/0": [] });
  expect(left).toBe(0);
  expect(content).toMatchObject({ basics: base.basics, skills: base.skills, education: [{ institution: "University" }] });
  expect(content.work?.map(({ name, highlights }) => [name, highlights])).toEqual([["Now Ltd", ["Moved to Go"]]]);
  expect(content.projects).toBeUndefined();
  expect(content.references).toBeUndefined();
});
