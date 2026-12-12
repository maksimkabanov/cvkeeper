import { describe, expect, it } from "vitest";
import { hoistNestedProjects } from "./nested-projects";

describe("hoistNestedProjects", () => {
  it("moves projects of a work entry with an id to projects, linked by that id", () => {
    const id = "6f1c2a4e-8b3d-4c5e-9f70-1a2b3c4d5e6f";
    expect(
      hoistNestedProjects({
        work: [
          {
            id,
            name: "Acme",
            projects: [
              { id: "p-1", name: "Shop", technologies: ["React"] },
              { name: "Bank", entity: "Wrong", workId: "wrong" },
            ],
          },
        ],
      }),
    ).toEqual({
      value: {
        work: [{ id, name: "Acme" }],
        projects: [
          { id: "p-1", name: "Shop", technologies: ["React"], workId: id, entity: "Acme" },
          { name: "Bank", workId: id, entity: "Acme" },
        ],
      },
      hoisted: [
        { path: "work[0].projects[0]", name: "Shop", company: "Acme" },
        { path: "work[0].projects[1]", name: "Bank", company: "Acme" },
      ],
      assignedIds: [],
    });
  });

  it("puts them after the other projects of the same company", () => {
    const { value } = hoistNestedProjects({
      work: [
        { id: "acme", name: "Acme", projects: [{ name: "Nested Acme" }] },
        { name: "Globex", projects: [{ name: "Nested Globex" }] },
      ],
      projects: [
        { name: "Acme 1", workId: "acme" },
        { name: "Globex 1", entity: " globex " },
        { name: "Acme 2", workId: "acme" },
        { name: "Own" },
      ],
    });
    expect((value as { projects: { name: string }[] }).projects.map((item) => item.name)).toEqual([
      "Acme 1",
      "Globex 1",
      "Nested Globex",
      "Acme 2",
      "Nested Acme",
      "Own",
    ]);
  });

  it("gives an id to an entry with nested projects and none of its own, or a taken one", () => {
    const result = hoistNestedProjects({
      work: [
        { name: "Acme", projects: [{ name: "Shop" }] },
        { id: "dup", name: "Globex" },
        { id: "dup", name: "Initech", projects: [{ name: "Bank" }] },
        { id: "a b", projects: [{ name: "Blog" }] },
        { name: "Hooli" },
      ],
    });
    const value = result.value as { work: { id?: string }[]; projects: { workId?: string }[] };
    const ids = value.work.map((item) => item.id);
    expect(ids[1]).toBe("dup");
    expect(ids[4]).toBeUndefined();
    expect(result.assignedIds).toEqual([ids[0], ids[2], ids[3]]);
    expect(new Set(ids.slice(0, 4)).size).toBe(4);
    expect(value.projects.map((item) => item.workId)).toEqual([ids[0], ids[2], ids[3]]);
    // A work entry without a name gives its projects no entity
    expect(result.hoisted[2]).toEqual({ path: "work[3].projects[0]", name: "Blog", company: undefined });
  });

  it("leaves items that are not projects, to be dropped as unknown fields", () => {
    expect(
      hoistNestedProjects({
        work: [
          { id: "acme", name: "Acme", projects: ["Shop", {}] },
          { id: "globex", projects: "Bank" },
          "not an entry",
        ],
      }),
    ).toEqual({
      value: {
        work: [{ id: "acme", name: "Acme", projects: ["Shop"] }, { id: "globex", projects: "Bank" }, "not an entry"],
      },
      hoisted: [],
      assignedIds: [],
    });
  });

  it("leaves a document whose projects are not a list, and other values", () => {
    const content = { work: [{ projects: [{ name: "Shop" }] }], projects: { name: "Blog" } };
    expect(hoistNestedProjects(content).value).toBe(content);
    expect(hoistNestedProjects({ basics: {} }).value).toEqual({ basics: {} });
    expect(hoistNestedProjects([1]).value).toEqual([1]);
  });
});
