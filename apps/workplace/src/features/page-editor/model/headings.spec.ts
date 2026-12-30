import { describe, expect, it } from "vitest";
import { RESUME_SECTIONS } from "../../resumes/model/settings";
import { headingsOf, isInOrder, sectionOfMark, sectionsOf } from "./headings";

const mark = (path: string, top: number, height: number, ...fields: string[]) => ({
  path,
  fields,
  left: 0,
  top,
  width: 100,
  height,
});

const marks = [
  mark("basics", 0, 40),
  mark("basics", 0, 20, "name"),
  mark("basics", 50, 40, "summary"),
  mark("work", 100, 200),
  mark("work[0]", 120, 180),
  mark("work[0]", 120, 10, "name"),
  // Goes on on the next page
  mark("work", 400, 100),
  mark("work[1]", 400, 100),
  mark("education", 510, 60),
  mark("education[0]", 525, 45),
];

describe("headingsOf", () => {
  it("gives each section what is above its first entry, once", () => {
    expect(headingsOf(marks).map(({ path, top, height }) => [path, top, height])).toEqual([
      ["work", 100, 20],
      ["education", 510, 15],
    ]);
  });

  it("does not take the next section for an entry", () => {
    const [heading] = headingsOf([mark("work", 0, 30), mark("education", 40, 30)]);
    expect(heading.height).toBe(30);
  });
});

describe("sectionOfMark", () => {
  it("knows headings and the summary, and nothing the page may name so", () => {
    expect(headingsOf(marks).map(sectionOfMark)).toEqual(["work", "education"]);
    expect(sectionOfMark(mark("basics", 0, 1, "summary"))).toBe("summary");
    for (const other of [mark("work", 0, 1), mark("work[0]", 0, 1, "summary"), mark("meta", 0, 1, "#heading")]) {
      expect(sectionOfMark(other)).toBeUndefined();
    }
  });
});

describe("the order on the page", () => {
  it("is read from top to bottom, with the summary", () => {
    expect(sectionsOf(marks)).toEqual(["summary", "work", "education"]);
  });

  it("tells a page from before a move", () => {
    expect(isInOrder(marks, RESUME_SECTIONS)).toBe(true);
    expect(isInOrder(marks, ["summary", "education", "work"])).toBe(false);
  });
});
