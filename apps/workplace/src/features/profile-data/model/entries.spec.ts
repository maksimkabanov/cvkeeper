import { describe, expect, it } from "vitest";
import { addWorkProject } from "./employer-projects";
import type { JsonResume } from "./types";
import {
  addEntry,
  canAdd,
  followList,
  hasSection,
  hasSubstance,
  isBlankEntry,
  openEntry,
  removeEntry,
  restoreEntry,
  withoutBlankEntries,
} from "./entries";

const content = {
  basics: { profiles: [{ network: "GitHub" }, { network: "LinkedIn" }] },
  work: [{ id: "a", name: "Acme" }, { id: "b", name: "Beta" }],
  projects: [
    { name: "Own 1" },
    { name: "Acme 1", workId: "a", entity: "Acme" },
    { name: "Own 2" },
    { name: "Acme 2", workId: "a", entity: "Acme" },
  ],
} as JsonResume;

const own = { path: ["projects"] };
const names = (doc: JsonResume) => doc.projects?.map((project) => project.name);

describe("addEntry", () => {
  it("adds to the end, a job with an id", () => {
    const added = addEntry(content, { path: ["work"] });
    expect(added.index).toBe(2);
    expect(added.content.work?.[2]?.id).toMatch(/^[a-z0-9]{10}$/);
    expect(addEntry(content, own).index).toBe(4);
    expect(addEntry({}, { path: ["skills"] })).toEqual({ content: { skills: [{}] }, index: 0 });
    expect(addEntry({}, { path: ["basics", "profiles"] }).content).toEqual({
      basics: { profiles: [{}] },
    });
  });

  it("knows the limit of the API", () => {
    expect(canAdd(content, own)).toBe(true);
    const full = { projects: Array.from({ length: 10_000 }, () => ({})) } as JsonResume;
    expect(canAdd(full, own)).toBe(false);
  });
});

describe("removeEntry and restoreEntry", () => {
  it("undo each other", () => {
    const removed = removeEntry(content, own, 2);
    expect(names(removed)).toEqual(["Own 1", "Acme 1", "Acme 2"]);
    expect(restoreEntry(removed, own, 2, content.projects?.[2])).toEqual(content);
  });

  it("drop an empty list and bring it back", () => {
    const one = { skills: [{ name: "Go" }] } as JsonResume;
    const removed = removeEntry(one, { path: ["skills"] }, 0);
    expect(removed.skills).toBeUndefined();
    expect(restoreEntry(removed, { path: ["skills"] }, 0, { name: "Go" })).toEqual(one);
  });
});

describe("isBlankEntry", () => {
  it("does not count the links of a new entry", () => {
    const added = addWorkProject(content, 0);
    expect(isBlankEntry(added.content, own, added.index)).toBe(true);
    expect(isBlankEntry(content, own, 1)).toBe(false);
    expect(isBlankEntry({ work: [{ id: "a", name: " ", highlights: [""] }] } as JsonResume, { path: ["work"] }, 0)).toBe(true);
    const withProject = addWorkProject({ work: [{ id: "a" }] } as JsonResume, 0).content;
    expect(isBlankEntry(withProject, { path: ["work"] }, 0)).toBe(false);
    expect(isBlankEntry({ projects: [{ entity: "Acme" }] } as JsonResume, own, 0)).toBe(false);
  });
});

describe("hasSection", () => {
  it("does not count blank entries unless the section is open", () => {
    const blank = { languages: [{}] } as JsonResume;
    expect(hasSection(blank, "languages")).toBe(false);
    expect(hasSection(blank, "languages", true)).toBe(true);
    expect(hasSection({}, "languages", true)).toBe(false);
    expect(hasSection({ languages: [{ language: "English" }] }, "languages")).toBe(true);
  });

  it("does not take projects done at a company for the user's own", () => {
    const ofCompany = {
      work: [{ id: "a", name: "Acme" }],
      projects: [{ name: "Acme 1", workId: "a" }],
    } as JsonResume;
    expect(hasSection(ofCompany, "projects")).toBe(false);
    expect(hasSection(content, "projects")).toBe(true);
  });
});

describe("openEntry", () => {
  it("adds an entry to the end", () => {
    const opened = openEntry({ skills: [{ name: "Go" }] }, { path: ["skills"] });
    expect(opened).toEqual({ content: { skills: [{ name: "Go" }, {}] }, index: 1 });
  });

  it("opens the last entry again while it is blank", () => {
    const blank = { skills: [{ name: "Go" }, {}] } as JsonResume;
    expect(openEntry(blank, { path: ["skills"] })).toEqual({ content: blank, index: 1 });
  });

  it("adds nothing to a full list", () => {
    const full = { skills: Array.from({ length: 1000 }, () => ({ name: "Go" })) } as JsonResume;
    expect(openEntry(full, { path: ["skills"] })).toEqual({ content: full, index: undefined });
  });
});

describe("followList", () => {
  const lines = ["work", 1, "highlights"];
  it.each([
    { name: "stays when its entry is edited", after: { ...content, work: [content.work![0], { id: "b" }] }, path: lines },
    { name: "moves up after a removed entry", after: removeEntry(content, { path: ["work"] }, 0), path: ["work", 0, "highlights"] },
    { name: "ends with its entry", after: removeEntry(content, { path: ["work"] }, 1), path: undefined },
  ])("$name", ({ after, path }) => {
    expect(followList(content, after as JsonResume, lines)).toEqual(path);
  });
});

describe("restoreEntry of a project", () => {
  it.each([
    { name: "keeps its company", doc: content, workId: "a" },
    { name: "leaves a company that is gone", doc: { ...content, work: [] }, workId: undefined },
  ])("$name", ({ doc, workId }) => {
    const project = { name: "Back", workId: "a", entity: "Acme" };
    const restored = restoreEntry(doc as JsonResume, own, 0, project).projects?.[0];
    expect(restored).toMatchObject({ name: "Back", entity: "Acme" });
    expect(restored?.workId).toBe(workId);
  });
});

describe("hasSubstance", () => {
  it.each<[string, JsonResume, boolean]>([
    ["nothing", {}, false],
    ["only a name and contacts", { basics: { name: "Ada", email: "ada@example.com" } }, false],
    ["a blank entry", { work: [{ id: "w1" }], skills: [{}] }, false],
    ["a job title", { basics: { label: "Analyst" } }, true],
    ["a job", { work: [{ name: "Acme" }] }, true],
  ])("of a resume with %s", (_, content, expected) => {
    expect(hasSubstance(content)).toBe(expected);
  });
});

describe("withoutBlankEntries", () => {
  it("takes out what nobody filled in, but no job that has projects", () => {
    const filled = { work: [{ id: "a" }], projects: [{ name: "Acme 1", workId: "a" }], skills: [{ name: "Go" }] };
    expect(
      withoutBlankEntries({ ...filled, work: [{ id: "b" }, { id: "a" }, { id: "c", name: " " }], education: [{}] }),
    ).toEqual({ ...filled, education: undefined });
  });

  it("takes out a project left blank at a company, which stays", () => {
    expect(withoutBlankEntries(addWorkProject(content, 0).content)).toEqual(content);
  });

  it("gives back the same document when every entry says something", () => {
    expect(withoutBlankEntries(content)).toBe(content);
  });
});
