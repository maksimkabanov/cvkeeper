import { describe, expect, it } from "vitest";
import { ANY, choiceAskedOf, choiceState, chosenOf, fitting, hasWholeGroup, withChoice } from "./choice";
import type { ProfileDataSummary } from "./types";

const profile = (id: string, project = "") => ({ id, project }) as ProfileDataSummary;
const [a, b, c] = [profile("a", "Bank"), profile("b", " bank "), profile("c")];

describe("the address of a choice", () => {
  it.each(["replace", ANY] as const)("names %s and keeps the rest", (asked) => {
    const search = withChoice(new URLSearchParams("employee=e1"), asked);
    expect(choiceAskedOf(search)).toBe(asked);
    expect(withChoice(search, undefined).toString()).toBe("employee=e1");
  });

  it.each(["", "choose=delete-all", "choose=toString"])("has no action in %j", (search) => {
    expect(choiceAskedOf(new URLSearchParams(search))).toBeUndefined();
  });
});

describe("chosenOf", () => {
  it("reads the ids the list has sent", () => {
    expect(chosenOf(choiceState(new Set(["a", "b"])))).toEqual(["a", "b"]);
  });

  it.each([null, undefined, "a", {}, { profileIds: "a" }, { profileIds: [1] }])("chooses nothing with %j", (state) => {
    expect(chosenOf(state)).toEqual([]);
  });
});

it("a group is whole once another one follows it", () => {
  expect(hasWholeGroup([a, b], "project", "bank")).toBe(false);
  expect(hasWholeGroup([a, b, c], "project", "bank")).toBe(true);
});

it.each([
  ["employees", ["free", "unknown"]],
  ["sharing", ["taken", "unknown"]],
  ["pdfs", ["free", "taken", "unknown"]],
] as const)("%s can be done with %j", (action, ids) => {
  const employees = new Map([
    ["free", undefined],
    ["taken", "ada"],
  ]);
  expect(fitting(action, new Set(["free", "taken", "unknown"]), employees)).toEqual(ids);
});
