import { describe, expect, it } from "vitest";
import { fieldRows, isFullRow, type FieldDef } from "./field-rows";

const keys = (rows: FieldDef[][]) => rows.map((row) => row.map((def) => def.key));

describe("fieldRows", () => {
  it("puts short fields two per row and long ones alone", () => {
    const rows = fieldRows([
      { key: "a", kind: "text" },
      { key: "b", kind: "text" },
      { key: "c", kind: "text" },
      { key: "summary", kind: "long" },
      { key: "d", kind: "text", full: true },
    ]);
    expect(keys(rows)).toEqual([["a", "b"], ["c"], ["summary"], ["d"]]);
    expect(rows.map(isFullRow)).toEqual([false, false, true, true]);
  });

  it("puts start and end dates on a row of their own", () => {
    const rows = fieldRows([
      { key: "position", kind: "text" },
      { key: "organization", kind: "text" },
      { key: "url", kind: "text" },
      { key: "startDate", kind: "date" },
      { key: "endDate", kind: "date" },
      { key: "score", kind: "text" },
    ]);
    expect(keys(rows)).toEqual([
      ["position", "organization"],
      ["url"],
      ["startDate", "endDate"],
      ["score"],
    ]);
  });

  it("pairs a single date with other short fields", () => {
    const rows = fieldRows([
      { key: "issuer", kind: "text" },
      { key: "date", kind: "date" },
    ]);
    expect(keys(rows)).toEqual([["issuer", "date"]]);
  });
});
