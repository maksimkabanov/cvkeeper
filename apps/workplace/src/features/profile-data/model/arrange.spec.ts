import { describe, expect, it } from "vitest";
import {
  arrangeProfiles,
  groupsOf,
  MAIN_KEY,
  parseArrangement,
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
  // The same as in test/profile-list.e2e-spec.ts of the api
  it("puts the main profiles before the projects, and nowhere else", () => {
    const profiles = [
      profile("a", { project: "" }),
      profile("b", { project: "-1 Acme" }),
      profile("c", { project: "Acme", isMain: true }),
      profile("d", { isMain: true }),
    ];
    const by = (group: "project" | "label") =>
      groupsOf(arrangeProfiles(profiles, { sort: "updated_desc", group }), group).map(({ key, title, items }) => [
        key,
        title,
        idsOf(items),
      ]);
    expect(by("project")).toEqual([
      [MAIN_KEY, "", "dc"],
      ["-1 acme", "-1 Acme", "b"],
      ["", "", "a"],
    ]);
    expect(by("label")).toEqual([["", "", "dcba"]]);
  });

  it("names the groups of employees, namesakes together and nobody last", () => {
    const of = (id: string, fullName: string) => profile(id, { employee: { id: `e-${id}`, fullName } });
    const arranged = arrangeProfiles([profile("a", {}), of("b", "Zoe"), of("c", "Ada"), of("d", "ada ")], {
      sort: "updated_desc",
      group: "employee",
    });
    expect(groupsOf(arranged, "employee").map(({ title, items }) => [title, idsOf(items)])).toEqual([
      ["ada", "dc"],
      ["Zoe", "b"],
      ["", "a"],
    ]);
  });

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
  it.each([null, undefined, [], 1, "title_asc", { sort: "id", group: "content" }])(
    "takes %j as the default",
    (stored) => {
      expect(parseArrangement(stored)).toEqual({ sort: "updated_desc" });
    },
  );

  it("leaves out only the unknown value", () => {
    expect(parseArrangement({ sort: "id", group: "name" })).toEqual({
      sort: "updated_desc",
      group: "name",
    });
  });
});
