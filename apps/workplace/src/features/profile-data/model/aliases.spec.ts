import { describe, expect, it } from "vitest";
import { renameAliases } from "./aliases";

describe("renameAliases", () => {
  it("moves technologies of work and projects to keywords", () => {
    expect(
      renameAliases({
        work: [{ name: "Acme", technologies: ["React", "TypeScript"] }],
        projects: [{ name: "Shop", technologies: ["Angular"] }],
      }),
    ).toEqual({
      value: {
        work: [{ name: "Acme", keywords: ["React", "TypeScript"] }],
        projects: [{ name: "Shop", keywords: ["Angular"] }],
      },
      renamed: [
        { path: "work[0].technologies", to: "work[0].keywords" },
        { path: "projects[0].technologies", to: "projects[0].keywords" },
      ],
    });
  });

  it("merges with existing keywords, without repeats and blanks", () => {
    expect(
      renameAliases({
        projects: [{ keywords: ["React", "Jest"], technologies: ["react ", "", "Vitest"] }],
      }).value,
    ).toEqual({ projects: [{ keywords: ["React", "Jest", "Vitest"] }] });
  });

  it("removes an empty list without reporting it", () => {
    expect(renameAliases({ work: [{ name: "Acme", technologies: [] }] })).toEqual({
      value: { work: [{ name: "Acme" }] },
      renamed: [],
    });
  });

  it("leaves values it cannot move, to be dropped as unknown fields", () => {
    const content = {
      work: [
        { technologies: "React, Vue" },
        { technologies: ["React", 1] },
        { keywords: "x", technologies: ["React"] },
      ],
    };
    expect(renameAliases(content)).toEqual({ value: content, renamed: [] });
  });

  it("ignores other sections and documents that are not objects", () => {
    const content = { skills: [{ technologies: ["React"] }] };
    expect(renameAliases(content)).toEqual({ value: content, renamed: [] });
    expect(renameAliases([1])).toEqual({ value: [1], renamed: [] });
  });
});
