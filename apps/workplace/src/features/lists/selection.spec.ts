import { describe, expect, it } from "vitest";
import { addable, boxOver, hiddenOf, withItems } from "./selection";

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

  it.each([
    ["all of them", of("a"), ["a", "b", "c"], 5, true, { ids: ["b", "c"], all: true }],
    ["only as many as there is room for", of("z"), ["a", "b", "c"], 3, true, { ids: ["a", "b"], all: false }],
    ["those loaded of a longer list", of(), ["a", "b"], 5, false, { ids: ["a", "b"], all: false }],
    ["nobody over the limit", of("x", "y"), ["a"], 1, true, { ids: [], all: false }],
  ])("adds %s where only so many may be selected", (_, selected, found, max, complete, expected) => {
    expect(addable(selected, found, max, complete)).toEqual(expected);
  });
});
