import { describe, expect, it } from "vitest";
import { freeTitle, profileHeading } from "./names";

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

describe("freeTitle", () => {
  it("keeps a title nobody uses", () => {
    expect(freeTitle("New profile", ["CV"])).toBe("New profile");
  });

  it("adds the first free number", () => {
    expect(freeTitle("New profile", ["new profile "])).toBe("New profile 2");
    expect(freeTitle("Новый профиль", ["Новый профиль", "Новый профиль 2"])).toBe(
      "Новый профиль 3",
    );
  });

  it("counts on from a numbered title but keeps a year", () => {
    expect(freeTitle("CV 2", ["CV", "CV 2"])).toBe("CV 3");
    expect(freeTitle("CV 2026", ["CV 2026"])).toBe("CV 2026 2");
  });

  it("stays within the title limit", () => {
    const long = "x".repeat(200);
    expect(freeTitle(long, [long])).toBe(`${"x".repeat(198)} 2`);
  });
});
