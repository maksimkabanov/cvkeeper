import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dropDraft, keepDraft, keptDraft, type Draft } from "./draft";

const draft: Draft = {
  accountId: "ada",
  profileId: "p1",
  updatedAt: "2026-12-24T10:00:00.000Z",
  title: "Analyst",
  project: "",
  employeeId: null,
  content: { basics: { name: "Ada" }, work: [{}] },
};

describe("draft", () => {
  let room = Infinity;
  beforeEach(() => {
    room = Infinity;
    const items = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (value.length > room) throw new Error("QuotaExceededError");
        items.set(key, value);
      },
      removeItem: (key: string) => items.delete(key),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("gives the changes back as they were, blank entries too", () => {
    keepDraft(draft);
    expect(keptDraft("ada", "p1")).toEqual(draft);
  });

  it.each([
    ["another account", "bob", "p1"],
    ["another profile", "ada", "p2"],
  ])("is not given to %s", (_, accountId, profileId) => {
    keepDraft(draft);
    expect(keptDraft(accountId, profileId)).toBeUndefined();
  });

  it("is gone once dropped", () => {
    keepDraft(draft);
    dropDraft();
    expect(keptDraft("ada", "p1")).toBeUndefined();
  });

  it("leaves no older draft when the new one does not fit", () => {
    keepDraft(draft);
    room = 10;
    keepDraft({ ...draft, title: "Senior analyst" });
    expect(keptDraft("ada", "p1")).toBeUndefined();
  });

  it("does without a storage", () => {
    vi.stubGlobal("sessionStorage", undefined);
    keepDraft(draft);
    dropDraft();
    expect(keptDraft("ada", "p1")).toBeUndefined();
  });
});
