import { describe, expect, it } from "vitest";
import { boxOver, hiddenOf, withItems } from "./selection";

const of = (...ids: string[]) => new Set(ids);

describe("selection of a list", () => {
  it("adds those a search has found to those selected before it", () => {
    expect(withItems(of("a"), ["b", "c"], true)).toEqual(of("a", "b", "c"));
  });

  it("leaves out only the shown ones", () => {
    expect(withItems(of("a", "b", "c"), ["b", "c"], false)).toEqual(of("a"));
  });

  it.each([
    ["nothing selected", of(), ["a", "b"], true, { checked: false, indeterminate: false }],
    ["a part", of("a"), ["a", "b"], true, { checked: false, indeterminate: true }],
    ["all, and one that is hidden", of("a", "b", "z"), ["a", "b"], true, { checked: true, indeterminate: false }],
    ["only hidden ones", of("z"), ["a", "b"], true, { checked: false, indeterminate: false }],
    ["all that is loaded of a longer list", of("a", "b"), ["a", "b"], false, { checked: false, indeterminate: true }],
    ["an empty list", of("z"), [], true, { checked: false, indeterminate: false }],
  ])("shows the box over the list with %s", (_, selected, ids, complete, box) => {
    expect(boxOver(selected, ids, complete)).toEqual(box);
  });

  it("counts the selected ones that are not shown", () => {
    expect(hiddenOf(of("a", "b", "z"), ["a", "b", "c"])).toBe(1);
  });
});
