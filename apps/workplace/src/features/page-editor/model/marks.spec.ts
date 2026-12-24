import { describe, expect, it } from "vitest";
import { markAt, markNear, parseMarks, sameMark, type Mark } from "./marks";

const mark = (path: string, top: number, height: number, fields: string[] = []): Mark => ({
  path,
  fields,
  left: 10,
  top,
  width: 100,
  height,
});

describe("parseMarks", () => {
  it("keeps marks and leaves out anything else", () => {
    const good = mark("work[0]", 0, 10, ["name"]);
    expect(
      parseMarks([
        good,
        null,
        "work[0]",
        { ...good, path: 1 },
        { ...good, fields: undefined },
        { ...good, top: "1" },
        { ...good, width: NaN },
        { ...good, fields: ["name", 2], extra: "x" },
      ]),
    ).toEqual([good, good]);
    expect(parseMarks(undefined)).toEqual([]);
    expect(parseMarks({ length: 1 })).toEqual([]);
  });
});

describe("markAt", () => {
  const marks = [
    mark("work", 0, 200),
    mark("work[0]", 20, 80),
    mark("work[0]", 30, 10, ["summary"]),
    mark("work[1]", 100, 80),
  ];

  it("finds the innermost mark", () => {
    expect(markAt(marks, 50, 35)).toBe(marks[2]);
    expect(markAt(marks, 50, 60)).toBe(marks[1]);
    expect(markAt(marks, 50, 150)).toBe(marks[3]);
    expect(markAt(marks, 50, 10)).toBe(marks[0]);
    expect(markAt(marks, 5, 35)).toBeUndefined();
  });

  it("goes outwards past marks that are not accepted", () => {
    expect(markAt(marks, 50, 35, ({ fields }) => fields.length === 0)).toBe(marks[1]);
    expect(markAt(marks, 50, 10, ({ path }) => path !== "work")).toBeUndefined();
  });
});

describe("sameMark", () => {
  it("finds the element again, of its parts the nearest", () => {
    const parts = [mark("work[0]", 900, 100), mark("work[0]", 1200, 50)];
    const marks = [...parts, mark("work[0]", 910, 10, ["name"])];
    expect(sameMark(marks, mark("work[0]", 1150, 60))).toBe(parts[1]);
    expect(sameMark(marks, mark("work[0]", 0, 60, ["name"]))).toBe(marks[2]);
    expect(sameMark(marks, mark("work[1]", 0, 60))).toBeUndefined();
  });
});

describe("markNear", () => {
  const marks = [
    mark("work[0]", 0, 200),
    mark("work[0]", 10, 9, ["position"]),
    mark("work[0]", 20, 8, ["startDate", "endDate"]),
    mark("work[0]", 32, 60, ["summary"]),
    mark("work[0].keywords[0]", 110, 8),
    { ...mark("work[0].keywords[1]", 110, 8), left: 112 },
  ];

  it.each([
    ["on a date", 50, 24, marks[2]],
    ["between a position and a date, by the nearer one", 50, 19.8, marks[2]],
    ["on the edge of the paragraph under a date", 50, 34, marks[2]],
    ["inside of the paragraph", 50, 70, marks[3]],
    ["under a tag", 50, 128, marks[4]],
    ["beside a tag, by the nearer one", 111.5, 120, marks[5]],
    ["on an empty place of the entry", 50, 170, marks[0]],
    ["outside of everything", 400, 400, undefined],
  ])("finds what a finger means %s", (_where, x, y, expected) => {
    expect(markNear(marks, x, y)).toBe(expected);
  });

  it("leaves out what cannot be edited", () => {
    expect(markNear(marks, 50, 24, ({ fields }) => !fields.includes("startDate"))).toBe(marks[1]);
  });
});
