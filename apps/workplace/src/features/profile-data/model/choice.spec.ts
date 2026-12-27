import { describe, expect, it } from "vitest";
import { boxOf, choiceActionOf, choiceState, chosenOf, fits, hasWholeGroup, withChoice, withProfiles } from "./choice";
import type { ProfileDataSummary } from "./types";

const profile = (id: string, project = "") => ({ id, project }) as ProfileDataSummary;
const [a, b, c] = [profile("a", "Bank"), profile("b", " bank "), profile("c")];

describe("the address of a choice", () => {
  it("names the action and keeps the rest", () => {
    const search = withChoice(new URLSearchParams("employee=e1"), "replace");
    expect(choiceActionOf(search)).toBe("replace");
    expect(withChoice(search, undefined).toString()).toBe("employee=e1");
  });

  it.each(["", "choose=delete-all", "choose=toString"])("has no action in %j", (search) => {
    expect(choiceActionOf(new URLSearchParams(search))).toBeUndefined();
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

it("a group is added to what is chosen and taken out of it alone", () => {
  const chosen = withProfiles(new Set(["c"]), ["a", "b"], true);
  expect([...chosen].sort()).toEqual(["a", "b", "c"]);
  expect([...withProfiles(chosen, ["a", "b"], false)]).toEqual(["c"]);
});

describe("boxOf", () => {
  it.each([
    { chosen: [], complete: true, box: { checked: false, indeterminate: false } },
    { chosen: ["a"], complete: true, box: { checked: false, indeterminate: true } },
    { chosen: ["a", "b"], complete: true, box: { checked: true, indeterminate: false } },
    // More of the group may be on the next page
    { chosen: ["a", "b"], complete: false, box: { checked: false, indeterminate: true } },
    { chosen: ["c"], complete: true, box: { checked: false, indeterminate: false } },
  ])("$chosen of a and b, all loaded: $complete", ({ chosen, complete, box }) => {
    expect(boxOf(new Set(chosen), [a, b], complete)).toEqual(box);
  });
});

it("a group is whole once another one follows it", () => {
  expect(hasWholeGroup([a, b], "project", "bank")).toBe(false);
  expect(hasWholeGroup([a, b, c], "project", "bank")).toBe(true);
});

it("only profiles without an employee are chosen to make employees of", () => {
  const assigned = { ...a, employee: { id: "e", fullName: "Ada" } };
  expect([fits("employees", a), fits("employees", assigned), fits("sharing", assigned)]).toEqual([true, false, true]);
});
