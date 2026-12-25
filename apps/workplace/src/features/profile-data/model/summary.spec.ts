import { describe, expect, it } from "vitest";
import { profileTeaser, summaryOf } from "./summary";
import type { ProfileData } from "./types";

const record = (content: object): ProfileData =>
  ({
    id: "pd-1",
    title: "Backend CV",
    project: "Acme",
    content,
    visibility: "INTERNAL",
    employeeAccess: "READ",
    createdById: "user-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  }) as ProfileData;

describe("summaryOf", () => {
  it("takes what the list shows from the record", () => {
    const summary = summaryOf(
      record({
        basics: { name: "Jane Doe", label: "Engineer", image: "data:image/png;base64,AAAA", summary: " Ten years of Go\n" },
        work: [{ id: "w1", name: "Acme", position: "Lead" }],
        projects: [{ name: "At Acme", workId: "w1" }, { name: "Own" }],
        skills: [{ name: "Go" }, { name: "SQL" }],
      }),
    );

    expect(summary).toEqual({
      id: "pd-1",
      title: "Backend CV",
      project: "Acme",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
      employee: null,
      visibility: "INTERNAL",
      employeeAccess: "READ",
      hasRevision: false,
      name: "Jane Doe",
      label: "Engineer",
      imageUrl: "data:image/png;base64,AAAA",
      summary: "Ten years of Go",
      workPosition: "Lead",
      workName: "Acme",
      sectionCounts: expect.objectContaining({ work: 1, projects: 1, skills: 2, awards: 0 }),
    });
    expect(summary).not.toHaveProperty("content");
  });

  it("names the employee of the record", () => {
    const ada = { id: "e-1", fullName: "Ada Lovelace" };
    const known = [{ id: "e-2", fullName: "Zoe" }, ada];
    expect(summaryOf({ ...record({}), employeeId: "e-1" }, known).employee).toEqual(ada);
    expect(summaryOf({ ...record({}), employeeId: "e-3" }, known).employee).toBeNull();
  });

  it("has nulls for an empty document", () => {
    expect(summaryOf(record({}))).toMatchObject({
      name: null,
      label: null,
      imageUrl: null,
      summary: null,
      workPosition: null,
      workName: null,
    });
  });

  it("cuts a long text by whole characters", () => {
    const { summary } = summaryOf(record({ basics: { summary: "🚀".repeat(300) } }));
    expect(summary).toBe("🚀".repeat(200));
  });
});

describe("profileTeaser", () => {
  const job = { workPosition: "Lead", workName: "Acme" };

  it("prefers the summary to the first job", () => {
    expect(profileTeaser({ summary: "Ten years of Go", ...job })).toBe("Ten years of Go");
    expect(profileTeaser({ summary: null, ...job })).toBe("Lead, Acme");
  });

  it("leaves out an empty part of the job", () => {
    expect(profileTeaser({ summary: null, workPosition: "", workName: "Acme" })).toBe("Acme");
    expect(profileTeaser({ summary: null, workPosition: null, workName: null })).toBeUndefined();
  });
});
