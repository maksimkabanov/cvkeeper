import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { RESUME_SECTIONS } from "./settings";
import { shownSections } from "./shown-sections";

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
