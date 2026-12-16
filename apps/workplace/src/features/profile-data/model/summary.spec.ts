import { describe, expect, it } from "vitest";
import { summaryOf } from "./summary";
import type { ProfileData } from "./types";

const record = (content: object): ProfileData =>
  ({
    id: "pd-1",
    title: "Backend CV",
    project: "Acme",
    content,
    orgId: "org-1",
    createdById: "user-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  }) as ProfileData;

describe("summaryOf", () => {
  it("takes what the list shows from the record", () => {
    const summary = summaryOf(
      record({
        basics: { name: "Jane Doe", label: "Engineer", image: "data:image/png;base64,AAAA" },
        work: [{ id: "w1", name: "Acme" }],
        projects: [{ name: "At Acme", workId: "w1" }, { name: "Own" }],
        skills: [{ name: "Go" }, { name: "SQL" }],
      }),
    );

    expect(summary).toEqual({
      id: "pd-1",
      title: "Backend CV",
      project: "Acme",
      updatedAt: "2026-01-02T00:00:00.000Z",
      name: "Jane Doe",
      label: "Engineer",
      imageUrl: "data:image/png;base64,AAAA",
      sectionCounts: expect.objectContaining({ work: 1, projects: 1, skills: 2, awards: 0 }),
    });
    expect(summary).not.toHaveProperty("content");
  });

  it("has nulls for an empty document", () => {
    expect(summaryOf(record({}))).toMatchObject({ name: null, label: null, imageUrl: null });
  });
});
