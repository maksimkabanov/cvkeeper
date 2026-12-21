import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { missingParts } from "./missing";

describe("missingParts", () => {
  it("offers everything for an empty resume", () => {
    const { basics, sections } = missingParts({}, true);
    expect(basics).toEqual(["summary", "image", "location", "profiles"]);
    expect(sections).toContain("work");
    expect(sections).toHaveLength(11);
  });

  it("leaves out what is there, and counts blanks as missing", () => {
    const content = {
      basics: { summary: "Builds services.", location: { city: " " }, profiles: [{}] },
      skills: [{ name: "Go" }],
      languages: [{}],
    } as JsonResume;
    const { basics, sections } = missingParts(content, true);
    expect(basics).toEqual(["image", "location", "profiles"]);
    expect(sections).not.toContain("skills");
    expect(sections).toContain("languages");
  });

  it("offers no photo when the page would not show it", () => {
    expect(missingParts({}, false).basics).not.toContain("image");
  });
});
