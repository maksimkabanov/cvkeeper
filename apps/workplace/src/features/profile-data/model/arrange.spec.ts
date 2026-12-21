import { afterEach, describe, expect, it, vi } from "vitest";
import {
  arrangeProfiles,
  groupsOf,
  loadArrangement,
  parseArrangement,
  saveArrangement,
} from "./arrange";
import type { ProfileDataSummary } from "./types";

const profile = (id: string, own: Partial<ProfileDataSummary>) =>
  ({
    id,
    title: "CV",
    project: "",
    name: null,
    label: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...own,
  }) as ProfileDataSummary;
const idsOf = (profiles: ProfileDataSummary[]) => profiles.map(({ id }) => id).join("");

describe("arrangeProfiles", () => {
  it("sorts by the last change or the creation, newest first, then by id", () => {
    const profiles = [
      profile("a", { updatedAt: "2026-01-02T00:00:00.000Z" }),
      profile("b", { createdAt: "2026-01-03T00:00:00.000Z" }),
      profile("c", {}),
    ];
    expect(idsOf(arrangeProfiles(profiles, { sort: "updated_desc" }))).toBe("acb");
    expect(idsOf(arrangeProfiles(profiles, { sort: "created_desc" }))).toBe("bca");
    expect(idsOf(profiles)).toBe("abc");
  });

  // The same titles and order as in test/profile-list.e2e-spec.ts of the api
  it("sorts titles as the api does", () => {
    const titles = ["100% _a\\", "CV 2", "CV 10", "Élan", "Резюме", "резюме 3"];
    const profiles = [...titles].reverse().map((title, index) => profile(`${index}`, { title }));
    const sorted = (sort: "title_asc" | "title_desc") =>
      arrangeProfiles(profiles, { sort }).map(({ title }) => title);
    expect(sorted("title_asc")).toEqual(titles);
    expect(sorted("title_desc")).toEqual([...titles].reverse());
  });

  it("keeps groups together, those without a value last", () => {
    const profiles = [
      profile("a", { label: "  " }),
      profile("b", { label: "Lead\n Engineer" }),
      profile("c", { label: null }),
      profile("d", { label: "Аналитик" }),
      profile("e", { label: "lead\u00a0engineer " }),
      profile("f", { label: "Engineer" }),
    ];
    const arranged = arrangeProfiles(profiles, { sort: "updated_desc", group: "label" });
    expect(idsOf(arranged)).toBe("febdca");
    expect(groupsOf(arranged, "label").map(({ title, items }) => [title, idsOf(items)])).toEqual([
      ["Engineer", "f"],
      ["lead\u00a0engineer", "eb"],
      ["Аналитик", "d"],
      ["", "ca"],
    ]);
  });
});

describe("groupsOf", () => {
  it("is one group when there is nothing to group by", () => {
    const profiles = [profile("a", { project: "Acme" }), profile("b", {})];
    expect(groupsOf(profiles, undefined)).toEqual([
      { key: "", title: "", items: profiles, last: true },
    ]);
  });

  it("marks the last group, which may go on with the next page", () => {
    const profiles = [profile("a", { project: "Acme" }), profile("b", { project: "Globex" })];
    expect(groupsOf(profiles, "project").map(({ last }) => last)).toEqual([false, true]);
  });
});

describe("the stored arrangement", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([null, "", "{", "null", "[]", "1", '{"sort":"id","group":"content"}'])(
    "takes %j as the default",
    (text) => {
      expect(parseArrangement(text)).toEqual({ sort: "updated_desc" });
    },
  );

  it("leaves out only the unknown value", () => {
    expect(parseArrangement('{"sort":"id","group":"name"}')).toEqual({
      sort: "updated_desc",
      group: "name",
    });
  });

  it("is what was saved last", () => {
    const items = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, value),
      },
    });
    saveArrangement({ sort: "title_asc", group: "project" });
    expect(loadArrangement()).toEqual({ sort: "title_asc", group: "project" });
  });

  it("is the default when the browser blocks storage", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("blocked");
      },
    });
    expect(() => saveArrangement({ sort: "title_asc" })).not.toThrow();
    expect(loadArrangement()).toEqual({ sort: "updated_desc" });
  });
});
