import { describe, expect, it } from "vitest";
import { firstIssue } from "./first-issue";
import type { ResumeIssue } from "./validate";

const SECTIONS = ["basics", "work", "projects"] as const;
const content = {
  work: [{ id: "w1", name: "Acme" }],
  projects: [{ name: "Of Acme", workId: "w1" }, { name: "Own" }],
};
const issuesAt = (...paths: string[]): ResumeIssue[] =>
  paths.map((path) => ({ path, code: "invalidUrl" }));

describe("firstIssue", () => {
  it.each([
    ["none", [], "basics", undefined, undefined],
    ["the open section before the others", ["basics.url", "work[0].url"], "work", "work[0].url", "work"],
    ["the order of the sections, not of the issues", ["projects[1].url", "basics.url"], "work", "basics.url", "basics"],
    ["a project of an employer under work", ["projects[0].url"], "basics", "projects[0].url", "work"],
    ["an issue outside of the sections last", ["meta.canonical", "projects[1].url"], "basics", "projects[1].url", "projects"],
    ["an issue without a section", ["meta.canonical"], "basics", "meta.canonical", undefined],
  ] as const)("finds %s", (_, paths, open, path, section) => {
    const found = firstIssue(content, issuesAt(...paths), SECTIONS, open);
    expect(found?.issue.path).toBe(path);
    expect(found?.section).toBe(section);
  });
});
