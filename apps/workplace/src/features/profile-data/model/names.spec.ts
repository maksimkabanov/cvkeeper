import { describe, expect, it } from "vitest";
import { profileHeading } from "./names";

describe("profileHeading", () => {
  const profile = { title: "For startups", name: "Jane Doe", label: "Engineer" };

  it("leads with the title for a person, without their name", () => {
    expect(profileHeading(profile, "PERSONAL")).toEqual({
      main: "For startups",
      details: ["Engineer"],
    });
  });

  it("leads with the employee for a company", () => {
    expect(profileHeading(profile, "COMPANY")).toEqual({
      main: "Jane Doe",
      details: ["Engineer", "For startups"],
    });
  });

  it("knows the employee better than the document does", () => {
    const employee = { id: "e-1", fullName: "Jane Smith" };
    expect(profileHeading({ ...profile, employee }, "COMPANY").main).toBe("Jane Smith");
    expect(profileHeading({ ...profile, employee }, "PERSONAL").main).toBe("For startups");
  });

  it("falls back to the title while the document is empty", () => {
    const empty = { title: "New profile", name: null, label: null };
    expect(profileHeading(empty, "COMPANY")).toEqual({ main: "New profile", details: [] });
    expect(profileHeading(empty, "PERSONAL")).toEqual({ main: "New profile", details: [] });
  });
});
