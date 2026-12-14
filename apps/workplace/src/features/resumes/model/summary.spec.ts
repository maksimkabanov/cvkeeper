import { describe, expect, it } from "vitest";
import { resumeSummaryOf, type Resume } from "./settings";

const resume = (settings: Resume["settings"]): Resume =>
  ({
    id: "rs-2",
    title: "Backend, Acme (copy)",
    profileDataId: "pd-1",
    templateId: "classic",
    settings,
    orgId: "org-1",
    createdById: "user-1",
    createdAt: "2026-01-03T00:00:00.000Z",
    updatedAt: "2026-01-03T00:00:00.000Z",
  }) as Resume;

describe("resumeSummaryOf", () => {
  it("takes what the list shows from the resume", () => {
    expect(resumeSummaryOf(resume({ accentColor: "#0f766e", showPhoto: true }), "Backend CV")).toEqual({
      id: "rs-2",
      title: "Backend, Acme (copy)",
      templateId: "classic",
      accentColor: "#0f766e",
      updatedAt: "2026-01-03T00:00:00.000Z",
      profileDataId: "pd-1",
      profileDataTitle: "Backend CV",
    });
  });

  it("has no accent colour when the template default is used", () => {
    expect(resumeSummaryOf(resume({}), "Backend CV").accentColor).toBeNull();
  });
});
