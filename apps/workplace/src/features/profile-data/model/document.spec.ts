import { describe, expect, it } from "vitest";
import { cleanResume, getAt, moveItem, sameJson, setAt } from "./document";

describe("getAt / setAt", () => {
  it("reads nested values", () => {
    const doc = { work: [{ name: "Acme" }] };
    expect(getAt(doc, ["work", 0, "name"])).toBe("Acme");
    expect(getAt(doc, ["work", 3, "name"])).toBeUndefined();
  });

  it("writes without touching the original and shares other branches", () => {
    const basics = { name: "Jane" };
    const doc = { basics, work: [{ name: "Acme" }] };
    const next = setAt(doc, ["work", 0, "name"], "Globex");

    expect(next.work[0].name).toBe("Globex");
    expect(doc.work[0].name).toBe("Acme");
    expect(next.basics).toBe(basics);
  });

  it("creates missing objects and arrays", () => {
    expect(setAt({}, ["basics", "profiles", 0, "network"], "GitHub")).toEqual({
      basics: { profiles: [{ network: "GitHub" }] },
    });
  });
});

describe("moveItem", () => {
  it.each([
    [0, 2, ["b", "c", "a", "d"]],
    [3, 0, ["d", "a", "b", "c"]],
    [1, 2, ["a", "c", "b", "d"]],
    [0, 9, ["a", "b", "c", "d"]],
  ])("moves %i to %i", (from, to, expected) => {
    expect(moveItem(["a", "b", "c", "d"], from, to)).toEqual(expected);
  });
});

describe("cleanResume", () => {
  it("removes blank strings, null, and empty arrays and objects", () => {
    expect(
      cleanResume({
        basics: { name: "Jane", email: "", url: "  ", location: { city: "" } },
        work: [],
        skills: [{ name: "Frontend", keywords: ["React", "", "Vue"] }],
        meta: null,
      }),
    ).toEqual({
      basics: { name: "Jane" },
      skills: [{ name: "Frontend", keywords: ["React", "Vue"] }],
    });
  });

  it("keeps empty section items so the list keeps its shape", () => {
    expect(cleanResume({ work: [{ name: "" }, { name: "Acme" }] })).toEqual({
      work: [{}, { name: "Acme" }],
    });
  });

  it("returns an empty document for nothing", () => {
    expect(cleanResume(undefined)).toEqual({});
  });
});

describe("sameJson", () => {
  it("ignores the order of keys, at any depth", () => {
    expect(
      sameJson(
        { title: "CV", content: { work: [{ name: "Acme", position: "Dev" }] } },
        { content: { work: [{ position: "Dev", name: "Acme" }] }, title: "CV" },
      ),
    ).toBe(true);
  });

  it.each([
    ["a changed value", { a: 1 }, { a: 2 }],
    ["a missing key", { a: 1, b: 2 }, { a: 1 }],
    ["another key", { a: 1 }, { b: 1 }],
    ["another order of items", [1, 2], [2, 1]],
    ["a list and an object", [], {}],
    ["null and an object", null, {}],
  ])("tells %s apart", (_name, a, b) => {
    expect(sameJson(a, b)).toBe(false);
  });
});
