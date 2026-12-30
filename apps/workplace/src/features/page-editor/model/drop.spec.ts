import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { dropAt, dropItems, sectionKey, stepsOnto } from "./drop";

const mark = (path: string, left: number, top: number, width: number, height: number, ...fields: string[]) => ({
  path,
  fields,
  left,
  top,
  width,
  height,
});

const content = {
  basics: { summary: "Analyst" },
  work: [{ id: "a", name: "A" }, {}, { id: "c", name: "C" }, { id: "d", name: "D" }],
  projects: [{ name: "Own" }, { name: "One", workId: "a" }, { name: "Two", workId: "a" }, { name: "Else", workId: "c" }],
  skills: [{ name: "Go" }, { name: "SQL" }, { name: "Rust" }],
} as JsonResume;

const marks = [
  mark("basics", 0, 0, 500, 40, "summary"),
  mark("skills", 0, 50, 500, 40),
  mark("skills[0]", 0, 60, 40, 10),
  mark("skills[1]", 50, 60, 40, 10),
  // The next line
  mark("skills[2]", 0, 75, 40, 10),
  mark("work", 0, 100, 500, 400),
  mark("work[0]", 0, 120, 500, 180),
  mark("work[0]", 0, 120, 200, 10, "name"),
  mark("projects[1]", 0, 200, 500, 40),
  mark("projects[2]", 0, 250, 500, 40),
  // The blank second one is not on the page; the third goes on on the next page
  mark("work[2]", 0, 310, 500, 190),
  mark("projects[3]", 0, 400, 500, 40),
  mark("work", 0, 600, 500, 300),
  mark("work[2]", 0, 600, 500, 100),
  mark("work[3]", 0, 710, 500, 190),
];

const drop = (key: string, x: number, y: number) => dropAt(dropItems(marks, content, key), key, x, y);

describe("dropItems", () => {
  it.each([
    ["the entries the page shows", "work[0]", ["work[0]", "work[2]", "work[3]"]],
    ["projects of the same company only", "projects[1]", ["projects[1]", "projects[2]"]],
    ["sections, with the summary", sectionKey("work"), ["#summary", "#skills", "#work"]],
    ["nothing for what is not in a list", "basics", []],
  ])("gives %s", (_what, key, expected) => {
    expect(dropItems(marks, content, key).map((item) => item.key)).toEqual(expected);
  });
});

describe("dropAt", () => {
  it.each([
    ["past the next one", "work[0]", 720, "work[2]"],
    ["to the end", "work[0]", 5000, "work[3]"],
    ["to the start", "work[3]", -100, "work[0]"],
    ["to the page the one before ends on", "work[3]", 330, "work[2]"],
  ])("takes an entry %s", (_where, key, y, onto) => {
    expect(drop(key, 100, y)?.onto).toBe(onto);
  });

  it.each([
    ["over itself", 400],
    ["just above itself", 303],
    ["just below itself", 706],
  ])("leaves an entry let go %s", (_where, y) => {
    expect(drop("work[2]", 100, y)).toBeUndefined();
  });

  it("draws the line between two entries", () => {
    expect(drop("work[3]", 100, 300)?.line).toEqual({ left: 0, top: 305, width: 500, height: 0 });
  });

  it("goes by the side of an item in a row, and by its line", () => {
    expect(drop("skills[2]", 5, 65)?.onto).toBe("skills[0]");
    expect(drop("skills[2]", 55, 65)).toMatchObject({ onto: "skills[1]", line: { width: 0, height: 10 } });
    expect(drop("skills[0]", 35, 80)?.onto).toBe("skills[2]");
  });

  it("moves a section by the whole height of the others", () => {
    expect(drop(sectionKey("summary"), 100, 890)?.onto).toBe("#work");
    expect(drop(sectionKey("work"), 100, 5)?.onto).toBe("#summary");
  });
});

describe("stepsOnto", () => {
  it("counts the blank entries the page leaves out, and only those of the list", () => {
    expect(stepsOnto(content, "work[0]", "work[2]")).toBe(2);
    expect(stepsOnto(content, "projects[2]", "projects[1]")).toBe(-1);
    expect(stepsOnto(content, "projects[1]", "projects[3]")).toBe(0);
  });
});
