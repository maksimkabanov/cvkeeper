import { describe, expect, it } from "vitest";
import { removeEntry } from "../../profile-data/model/entries";
import { pathKey, type JsonResume } from "../../profile-data/model/types";
import type { Mark } from "./marks";
import { blockAt, blockOf, blocksOf, followBlock, parentOf, samePlace } from "./target";

const content = {
  basics: { name: "Jane", profiles: [{ network: "GitHub" }] },
  work: [
    { id: "a", name: "Acme", highlights: ["One", "Two"], keywords: ["Go"] },
    { id: "b", name: "Beta" },
  ],
  projects: [{ name: "Own" }, { name: "Nested", workId: "b" }],
  skills: [{ name: "React" }],
  languages: [{ language: "English" }, { language: "Spanish" }],
} as JsonResume;

const block = (path: string, ...fields: string[]) => {
  const found = blockOf({ path, fields }, content);
  return found && [found.path, found.focus && pathKey(found.focus)];
};

describe("blockOf", () => {
  it.each([
    { name: "a bullet", mark: ["work[0].highlights[1]"], opens: "work[0]", focus: "work[0].highlights[1]" },
    { name: "the dates of a job", mark: ["work[0]", "startDate", "endDate"], opens: "work[0]", focus: "work[0].startDate" },
    { name: "an empty place of a job", mark: ["work[0]"], opens: "work[0]", focus: undefined },
    { name: "a project of a job", mark: ["projects[1]", "name"], opens: "projects[1]", focus: "projects[1].name" },
    { name: "a group of skills", mark: ["skills[0]", "name"], opens: "skills[0]", focus: "skills[0].name" },
    { name: "a language", mark: ["languages[1]", "fluency"], opens: "languages", focus: "languages[1].fluency" },
    { name: "the heading of a section", mark: ["work"], opens: "work", focus: undefined },
    { name: "the name of the person", mark: ["basics", "name"], opens: "basics", focus: "basics.name" },
    { name: "a city", mark: ["basics.location", "city"], opens: "basics", focus: "basics.location.city" },
    { name: "an online profile", mark: ["basics.profiles[0]"], opens: "basics", focus: "basics.profiles[0]" },
    { name: "the summary", mark: ["basics", "summary"], opens: "basics.summary", focus: "basics.summary" },
  ])("opens $opens for $name", ({ mark: [path, ...fields], opens, focus }) => {
    expect(block(path, ...fields)).toEqual([opens, focus]);
  });

  it.each(["", "work[3]", "meta", "meta[0]", "languages[7]", "__proto__[0]", "constructor", 'work[0].a"b'])(
    "refuses %j, which the editor does not know",
    (path) => {
      expect(block(path)).toBeUndefined();
    },
  );

  it("refuses a name of a field that is none", () => {
    expect(block("work[0]", '"] *')).toBeUndefined();
  });
});

describe("parentOf", () => {
  it.each([
    ["projects[1]", "work[1]"],
    ["projects[0]", "projects"],
    ["work[0]", "work"],
    ["basics.summary", "basics"],
    ["work", undefined],
    ["basics", undefined],
  ])("leads from %s to %s", (path, parent) => {
    expect(parentOf(path, content)).toBe(parent);
  });
});

describe("followBlock", () => {
  const first = removeEntry(content, { path: ["work"] }, 0);

  it("finds the entry and the cursor after one before it is gone", () => {
    const focus = ["work", 1, "name"];
    expect(followBlock(content, first, { path: "work[1]", focus })).toEqual({ path: "work[0]", focus: ["work", 0, "name"] });
  });

  it.each([
    ["work[0]", undefined],
    ["work", "work"],
    ["basics.summary", "basics.summary"],
  ])("takes %s to %s", (path, now) => {
    expect(followBlock(content, first, { path })?.path).toBe(now);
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

describe("blocks of a page", () => {
  const mark = (path: string, top: number, height: number, ...fields: string[]): Mark => ({
    path,
    fields,
    left: 0,
    top,
    width: 100,
    height,
  });
  const marks = [
    mark("basics", 0, 20),
    mark("basics", 2, 5, "name"),
    mark("basics", 30, 10, "summary"),
    mark("work", 50, 100),
    mark("work[0]", 60, 40),
    mark("work[0].highlights[1]", 80, 5),
    // Goes on on the next page
    mark("work[0]", 110, 30),
    mark("languages", 200, 40),
    mark("languages[0]", 210, 10),
    mark("nonsense[0]", 300, 10),
  ];

  it("gives every block once with the boxes around all of it, in the order of the page", () => {
    const boxes = [...blocksOf(marks, content)].map(([path, found]) => [path, found.map(({ top }) => top)]);
    expect(boxes).toEqual([
      ["basics", [0]],
      ["basics.summary", [30]],
      ["work", [50]],
      ["work[0]", [60, 110]],
      ["languages", [200]],
    ]);
  });

  it.each([
    { where: "a bullet", y: 82, path: "work[0]", focus: ["work", 0, "highlights", 1] },
    { where: "the heading", y: 52, path: "work", focus: undefined },
    { where: "a language", y: 212, path: "languages", focus: ["languages", 0] },
    { where: "what is unknown", y: 305, path: undefined, focus: undefined },
  ])("opens the block under the pointer on $where", ({ y, path, focus }) => {
    const found = blockAt(marks, content, 50, y, () => true);
    expect([found?.path, found?.focus]).toEqual([path, focus]);
  });
});
