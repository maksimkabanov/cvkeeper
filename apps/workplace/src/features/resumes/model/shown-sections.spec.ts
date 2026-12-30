import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { RESUME_SECTIONS } from "./settings";
import { moveSectionBy, shownSections } from "./shown-sections";

const content = {
  basics: { summary: "Analyst" },
  work: [{ id: "a", name: "Acme" }],
  // Belongs to the company, so there is no section of projects
  projects: [{ name: "Nested", workId: "a" }],
  skills: [{}],
  education: [{ institution: "MIT" }],
} as JsonResume;

describe("shownSections", () => {
  it("leaves out sections with nothing to show", () => {
    expect(shownSections(RESUME_SECTIONS, content)).toEqual(["summary", "work", "education"]);
  });
});

describe("moveSectionBy", () => {
  it("passes the next section the resume has, not one it lacks", () => {
    const moved = moveSectionBy(RESUME_SECTIONS, content, "summary", 1);
    expect(moved && shownSections(moved, content)).toEqual(["work", "summary", "education"]);
  });

  it("gives nothing to store for the way back to the default order", () => {
    const moved = moveSectionBy(RESUME_SECTIONS, content, "education", -1) || [];
    expect(moveSectionBy(moved, content, "education", 1)).toBeUndefined();
  });

  it.each([
    ["the first one up", "summary", -1],
    ["the last one down", "education", 1],
    ["one that is not shown", "projects", 1],
  ] as const)("does not move %s", (_which, section, by) => {
    expect(moveSectionBy(RESUME_SECTIONS, content, section, by)).toBe(false);
  });
});
