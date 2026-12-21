import { describe, expect, it } from "vitest";
import { markAt, parseMarks, sameMark, type Mark } from "./marks";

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
