import { describe, expect, it } from "vitest";
import {
  bySection,
  chosenChanges,
  chosenResumeIds,
  placeKeys,
  profileIdsOf,
  resolveChosen,
  shorten,
  withChosen,
  type ProfileChanges,
  type Skipped,
} from "./replace";

const change = (path: string, invalid = false) => ({
  path,
  invalid,
  entry: null,
  segments: [],
  removal: null,
});

const profile: ProfileChanges = {
  id: "p1",
  title: "CV",
  updatedAt: "2026-01-01T00:00:00.000Z",
  changes: [change("basics.label"), change("work.0.name"), change("work.1.name", true)],
};

const none: Skipped = new Set();

const resume = (id: string, profileDataId: string) => ({ id, title: id, profileDataId });

describe("chosenResumeIds", () => {
  it("reads the choice from the route", () => {
    expect(chosenResumeIds({ resumeIds: ["r1"] })).toEqual(["r1"]);
  });

  it("means everything without a choice", () => {
    expect(chosenResumeIds(null)).toBeUndefined();
    expect(chosenResumeIds({ other: 1 })).toBeUndefined();
    expect(chosenResumeIds({ resumeIds: [] })).toBeUndefined();
  });
});

describe("profileIdsOf", () => {
  it("names a profile shared by resumes once", () => {
    expect(profileIdsOf([resume("r1", "p1"), resume("r2", "p2"), resume("r3", "p1")])).toEqual([
      "p1",
      "p2",
    ]);
  });
});

describe("resolveChosen", () => {
  const resumes = [resume("r1", "p1"), resume("r2", "p1"), resume("r3", "p2")];

  it("finds the other resumes that show the same profiles", () => {
    const { chosen, shared, gone } = resolveChosen(resumes, ["r1"]);
    expect(chosen.map(({ id }) => id)).toEqual(["r1"]);
    expect(shared.map(({ id }) => id)).toEqual(["r2"]);
    expect(gone).toBe(false);
  });

  it("does not name a chosen resume as another one", () => {
    expect(resolveChosen(resumes, ["r1", "r2"]).shared).toEqual([]);
  });

  it("notices a deleted resume", () => {
    expect(resolveChosen(resumes, ["r1", "deleted"]).gone).toBe(true);
  });
});

describe("chosenChanges", () => {
  it("takes every change but the impossible ones", () => {
    expect(chosenChanges([profile], none)).toEqual([
      { id: "p1", updatedAt: profile.updatedAt, paths: ["basics.label", "work.0.name"] },
    ]);
  });

  it("leaves out what the user skipped, and profiles with nothing left", () => {
    const one = withChosen(none, "p1", ["basics.label"], false);
    expect(chosenChanges([profile], one)[0].paths).toEqual(["work.0.name"]);

    const all = withChosen(one, "p1", ["work.0.name"], false);
    expect(chosenChanges([profile], all)).toEqual([]);

    const back = withChosen(all, "p1", ["basics.label", "work.0.name"], true);
    expect(chosenChanges([profile], back)[0].paths).toHaveLength(2);
  });
});

describe("shorten", () => {
  const text = (value: string) => ({ text: value, match: false });
  const match = { text: "x", match: true };

  it("keeps the text next to a match", () => {
    const long = `start${"-".repeat(200)}end`;
    const [before, , between, , after] = shorten([
      text(long),
      match,
      text(long),
      match,
      text(long),
    ]).map((segment) => segment.text);
    expect(before).toMatch(/^…-+end$/);
    expect(between).toMatch(/^start-+…-+end$/);
    expect(after).toMatch(/^start-+…$/);
  });

  it("leaves short texts and matches whole", () => {
    const segments = [text("a "), { text: "y".repeat(200), match: true }, text(" b")];
    expect(shorten(segments)).toEqual(segments);
  });
});

describe("placeKeys", () => {
  it("names the section and the field", () => {
    expect(placeKeys("work.0.highlights.2")).toEqual({
      section: "profileEditor.sections.work.title",
      field: [
        "profileEditor.sections.work.labels.highlights",
        "profileEditor.fields.highlights",
      ],
    });
    expect(placeKeys("basics.profiles.0.network").field).toEqual([
      "profileEditor.fields.network",
    ]);
  });
});

describe("bySection", () => {
  it("sorts by section and keeps the order inside one", () => {
    const changes = ["work.0.name", "other.0.name", "basics.label", "work.0.keywords.1"].map(
      (path) => change(path),
    );
    expect(bySection(changes, ["basics", "work"]).map(({ path }) => path)).toEqual([
      "basics.label",
      "work.0.name",
      "work.0.keywords.1",
      "other.0.name",
    ]);
  });
});
