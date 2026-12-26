import { describe, expect, it } from "vitest";
import type { Mark } from "../page-editor/model/marks";
import { diffRevision } from "./revision-diff";
import { changedMarks } from "./revision-marks";

const mark = (path: string, ...fields: string[]): Mark => ({ path, fields, left: 0, top: 0, width: 1, height: 1 });
const PAGE = [
  mark("basics", "name"),
  mark("basics", "location"),
  mark("work"),
  mark("work[0]"),
  mark("work[0]", "position"),
  mark("work[0]", "startDate", "endDate"),
  mark("work[0]", "highlights"),
  mark("work[0].highlights[0]"),
  mark("work[0].highlights[1]"),
  mark("work[1]"),
  mark("work[1]", "position"),
];
const acme = { name: "Acme", position: "Developer", startDate: "2020-01", highlights: ["Built it"] };
const globex = { name: "Globex", position: "Lead", startDate: "2022-05" };
const company = { basics: { name: "Ada", location: { city: "London" } }, work: [acme, globex] };

const inShort = (employee: object) => {
  const { shown, unseen } = changedMarks(diffRevision(company, employee), PAGE);
  return [...shown.map(({ kind, path, fields }) => [kind, path, ...fields].join(" ")), unseen];
};

describe("changedMarks", () => {
  it.each([
    ["a field, and nothing else of its entry", { ...company, work: [{ ...acme, position: "Head" }, globex] }, [
      "changed work[0] position",
      0,
    ]],
    ["the line that took the place of another", { ...company, work: [{ ...acme, highlights: ["Ran it"] }, globex] }, [
      "changed work[0].highlights[0]",
      0,
    ]],
    ["a part of a field", { ...company, basics: { name: "Ada", location: { city: "Paris" } } }, [
      "changed basics location",
      0,
    ]],
    ["only the new line of a list", { ...company, work: [{ ...acme, highlights: ["Built it", "Ran it"] }, globex] }, [
      "changed work[0].highlights[1]",
      0,
    ]],
    // The page has no place for the one that is gone
    ["all of a new entry, where it stands", { ...company, work: [acme, { name: "New", startDate: "2025-01" }] }, [
      "added work[1]",
      1,
    ]],
    ["what the page does not show", { ...company, work: [{ ...acme, url: "https://acme.co" }, globex] }, [1]],
  ])("marks %s", (_case, employee, expected) => {
    expect(inShort(employee)).toEqual(expected);
  });
});
