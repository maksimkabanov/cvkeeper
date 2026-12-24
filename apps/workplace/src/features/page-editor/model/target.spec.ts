import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { entriesOf, samePlace, targetOf } from "./target";

const content = {
  basics: { name: "Jane", profiles: [{ network: "GitHub" }] },
  work: [{ id: "a", name: "Acme", highlights: ["One", "Two"], keywords: ["Go"] }],
  projects: [{ name: "Own" }, { name: "Nested", workId: "a" }],
  skills: [{ name: "React" }],
} as JsonResume;

const target = (path: string, ...fields: string[]) => targetOf({ path, fields }, content);
const keys = (path: string, ...fields: string[]) =>
  target(path, ...fields)?.fields.map((def) => def.key);

describe("targetOf", () => {
  it("edits the fields an element shows", () => {
    expect(keys("work[0]", "startDate", "endDate")).toEqual(["startDate", "endDate"]);
    expect(target("work[0]", "name")).toMatchObject({ section: "work", base: ["work", 0] });
    expect(keys("basics", "summary")).toEqual(["summary"]);
    expect(keys("basics", "image")).toEqual(["image"]);
  });

  it("edits the whole entry when no fields are named", () => {
    expect(keys("skills[0]")).toEqual(["name", "level", "keywords"]);
    expect(keys("basics.profiles[0]")).toEqual(["network", "username", "url"]);
    expect(keys("basics")).toContain("image");
  });

  it("edits the address in parts, though the page shows one line", () => {
    expect(target("basics.location", "city", "region", "countryCode")).toMatchObject({
      labels: "location",
      base: ["basics", "location"],
    });
    expect(keys("basics.location", "city", "region", "countryCode")).toEqual([
      "countryCode",
      "city",
      "region",
    ]);
  });

  it("edits the list a clicked item is in", () => {
    expect(target("work[0].highlights[1]")).toMatchObject({ base: ["work", 0], item: 1 });
    expect(keys("work[0].highlights[1]")).toEqual(["highlights"]);
    expect(keys("work[0].keywords[0]")).toEqual(["keywords"]);
  });

  it("keeps the company of a project done at a work entry out of its fields", () => {
    expect(target("projects[1]")).toMatchObject({ section: "work", labels: "projects" });
    expect(keys("projects[1]", "roles", "entity", "type")).toEqual(["type", "roles"]);
    expect(target("projects[0]")).toMatchObject({ section: "projects" });
    expect(keys("projects[0]")).toContain("entity");
  });

  it("refuses sections, entries that are gone and unknown paths", () => {
    for (const path of [
      "",
      "work",
      "work[3]",
      "meta",
      "meta[0]",
      "basics.profiles",
      "basics.profiles[4]",
      "work[0].id",
      "work[0].highlights",
      "work[0].highlights[0][1]",
      "__proto__[0]",
      "constructor",
    ]) {
      expect(target(path), path).toBeUndefined();
    }
    expect(target("work[0]", "id")).toBeUndefined();
  });
});

describe("samePlace", () => {
  it("tells when a list on the way changed", () => {
    const longer = { ...content, projects: [{}, {}, {}] };
    expect(samePlace(content, longer, ["work", 0, "highlights", 1])).toBe(true);
    expect(samePlace(content, longer, ["projects", 1])).toBe(false);
    expect(samePlace(content, {}, ["work", 0])).toBe(false);
    expect(samePlace(content, {}, ["basics"])).toBe(true);
  });
});

describe("samePlace after a move", () => {
  const [a, b] = [{ name: "A" }, { name: "B" }];

  it("refuses an entry that stands elsewhere now", () => {
    expect(samePlace({ work: [a, b] }, { work: [b, a] }, ["work", 0, "highlights", 0])).toBe(false);
  });

  it("takes one that was only changed", () => {
    expect(samePlace({ work: [a, b] }, { work: [{ name: "A2" }, b] }, ["work", 0])).toBe(true);
  });
});

describe("entriesOf", () => {
  const mark = (path: string, top: number, ...fields: string[]) => ({ path, fields, left: 0, top, width: 100, height: 10 });

  it("gives every entry once, in the order of the page, without sections and unknown paths", () => {
    const marks = [
      mark("basics", 0),
      mark("basics", 1, "name"),
      mark("basics.location", 2, "city"),
      mark("basics.profiles[0]", 3),
      mark("skills", 10),
      mark("skills[0]", 11),
      mark("skills[0].keywords[0]", 12),
      mark("work", 20),
      mark("work[0]", 21),
      mark("projects[1]", 25),
      // Goes on on the next page
      mark("work[0]", 30),
      mark("work[7]", 40),
      mark("nonsense[0]", 50),
    ];
    expect(entriesOf(marks, content).map(({ path, top, fields }) => [path, top, fields])).toEqual([
      ["basics", 0, []],
      ["basics.profiles[0]", 3, []],
      ["skills[0]", 11, []],
      ["work[0]", 21, []],
      ["projects[1]", 25, []],
    ]);
  });

  it("knows an entry of which only a field is marked", () => {
    expect(entriesOf([mark("skills[0]", 5, "name")], content)).toEqual([mark("skills[0]", 5)]);
  });
});
