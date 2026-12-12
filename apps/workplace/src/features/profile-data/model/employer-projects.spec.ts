import { describe, expect, it } from "vitest";
import {
  addWorkProject,
  linkProjects,
  moveProject,
  newWorkId,
  ownProjects,
  projectsOf,
  removeWork,
  renameWork,
  sectionItemCount,
  sectionOfIssue,
} from "./employer-projects";
import type { JsonResume } from "./types";
import { validateResume } from "./validate";

/** Two employers with two projects each, and one own project. */
const resume = (): JsonResume => ({
  work: [
    { id: "acme", name: "Acme" },
    { id: "globex", name: "Globex" },
  ],
  projects: [
    { name: "Shop", workId: "acme", entity: "Acme" },
    { name: "Bank", workId: "globex", entity: "Globex" },
    { name: "Blog" },
    { name: "Cart", workId: "acme", entity: "Acme" },
    { name: "Loans", workId: "globex", entity: "Globex" },
  ],
});

const names = (content: JsonResume) => content.projects?.map((project) => project.name);

describe("newWorkId", () => {
  it("makes ids the API accepts", () => {
    const id = newWorkId();
    expect(id).toMatch(/^[a-z0-9]{10}$/);
    expect(validateResume({ work: [{ id }] })).toEqual([]);
    expect(newWorkId()).not.toBe(id);
  });
});

describe("validateResume", () => {
  it("reports a malformed id as such, not as a date", () => {
    expect(validateResume({ work: [{ id: "a b" }], projects: [{ workId: "x/y" }] })).toEqual([
      { path: "work[0].id", code: "invalidId" },
      { path: "projects[0].workId", code: "invalidId" },
    ]);
  });
});

describe("linkProjects", () => {
  it("leaves a linked document as it is", () => {
    const content = resume();
    expect(linkProjects(content)).toEqual({ content, linked: 0 });
  });

  it("links projects by company name when no work entry has an id", () => {
    const { content, linked } = linkProjects({
      work: [{ name: "Acme" }, { name: "Globex" }],
      projects: [{ name: "Shop", entity: "ACME " }, { name: "Blog", entity: "Me" }, { name: "Tool" }],
    });
    const [acme] = content.work ?? [];
    expect(acme.id).toEqual(expect.any(String));
    expect(content.projects).toEqual([
      { name: "Shop", entity: "Acme", workId: acme.id },
      { name: "Blog", entity: "Me" },
      { name: "Tool" },
    ]);
    expect(linked).toBe(1);
  });

  it("puts a project under the period of the same company it started during", () => {
    const { content } = linkProjects({
      work: [
        { name: "Acme", startDate: "2015", endDate: "2017-06" },
        { name: "Acme", startDate: "2020-01" },
      ],
      projects: [
        { name: "Late", entity: "Acme", startDate: "2021-03" },
        { name: "Early", entity: "Acme", startDate: "2016" },
        { name: "Undated", entity: "Acme" },
      ],
    });
    const [first, second] = content.work ?? [];
    expect(content.projects?.map((project) => project.workId)).toEqual([
      second.id,
      first.id,
      first.id,
    ]);
  });

  it("does not link by name once work entries have ids", () => {
    const { content, linked } = linkProjects({
      work: [{ id: "acme", name: "Acme" }],
      projects: [{ name: "Blog", entity: "Acme" }],
    });
    expect(content.projects).toEqual([{ name: "Blog", entity: "Acme" }]);
    expect(linked).toBe(0);
  });

  it("still links by name when the only ids are ones the import assigned", () => {
    const { content, linked } = linkProjects(
      {
        work: [{ id: "new1", name: "Acme" }, { name: "Globex" }],
        projects: [
          { name: "Shop", workId: "new1", entity: "Acme" },
          { name: "Bank", entity: "Globex" },
        ],
      },
      ["new1"],
    );
    const globex = content.work?.[1].id;
    expect(content.work?.[0].id).toBe("new1");
    expect(content.projects).toEqual([
      { name: "Shop", workId: "new1", entity: "Acme" },
      { name: "Bank", workId: globex, entity: "Globex" },
    ]);
    // Only the project linked by its company name counts
    expect(linked).toBe(1);
  });

  it("gives new ids to entries without one, with a bad one or with a taken one", () => {
    const { content } = linkProjects({
      work: [{ id: "acme" }, {}, { id: "acme" }, { id: "a b" }],
      projects: [{ name: "Shop", workId: "acme" }],
    });
    const ids = content.work?.map((item) => item.id) ?? [];
    expect(ids[0]).toBe("acme");
    expect(new Set(ids).size).toBe(4);
    expect(validateResume(content)).toEqual([]);
    // The first entry with a duplicate id keeps it, and its projects
    expect(content.projects).toEqual([{ name: "Shop", workId: "acme" }]);
  });

  it("drops a workId that names no work entry", () => {
    const { content } = linkProjects({
      work: [{ id: "acme", name: "Acme" }],
      projects: [{ name: "Bank", workId: "gone", entity: "Globex" }],
    });
    expect(content.projects).toEqual([{ name: "Bank", entity: "Globex" }]);
  });

  it("keeps the company name of linked projects as their entity", () => {
    const { content } = linkProjects({
      work: [{ id: "acme", name: "Acme Inc." }],
      projects: [{ name: "Shop", workId: "acme", entity: "Acme" }],
    });
    expect(content.projects?.[0].entity).toBe("Acme Inc.");
  });

  it("does not add sections the document has not got", () => {
    expect(linkProjects({ basics: { name: "Jane" } }).content).toEqual({ basics: { name: "Jane" } });
  });
});

describe("projectsOf and ownProjects", () => {
  it("split projects by work entry", () => {
    const content = resume();
    expect(projectsOf(content, "acme")).toEqual([0, 3]);
    expect(projectsOf(content, "globex")).toEqual([1, 4]);
    expect(projectsOf(content, undefined)).toEqual([]);
    expect(ownProjects(content)).toEqual([2]);
  });

  it("count a project of a missing work entry as own", () => {
    expect(ownProjects({ projects: [{ workId: "gone" }] })).toEqual([0]);
  });
});

describe("renameWork", () => {
  it("renames the entry and the entity of its projects only", () => {
    const content = renameWork(resume(), 0, "Acme Corp");
    expect(content.work?.[0].name).toBe("Acme Corp");
    expect(content.projects?.map((project) => project.entity)).toEqual([
      "Acme Corp",
      "Globex",
      undefined,
      "Acme Corp",
      "Globex",
    ]);
  });

  it("keeps projects linked while the name passes through another company's name", () => {
    let content = renameWork(resume(), 1, "Acme");
    content = renameWork(content, 1, "Acme Labs");
    expect(projectsOf(content, "acme")).toEqual([0, 3]);
    expect(content.projects?.[0].entity).toBe("Acme");
    expect(content.projects?.[1].entity).toBe("Acme Labs");
  });
});

describe("addWorkProject", () => {
  it("adds a linked project after the entry's last project", () => {
    const { content, index } = addWorkProject(resume(), 0);
    expect(index).toBe(4);
    expect(content.projects?.[4]).toEqual({ workId: "acme", entity: "Acme" });
    expect(projectsOf(content, "acme")).toEqual([0, 3, 4]);
  });

  it("adds the first project of an entry at the end", () => {
    const start: JsonResume = { work: [{ id: "w1" }], projects: [{ name: "Blog" }] };
    const { content, index } = addWorkProject(start, 0);
    expect(index).toBe(1);
    expect(content.projects).toEqual([{ name: "Blog" }, { workId: "w1" }]);
  });

  it("does nothing for an entry without an id", () => {
    const start: JsonResume = { work: [{ name: "Acme" }] };
    expect(addWorkProject(start, 0)).toEqual({ content: start, index: -1 });
  });
});

describe("removeWork", () => {
  it("removes the entry with its projects", () => {
    const content = removeWork(resume(), 0, true);
    expect(content.work?.map((item) => item.id)).toEqual(["globex"]);
    expect(names(content)).toEqual(["Bank", "Blog", "Loans"]);
  });

  it("keeps the projects as own projects, with their company name", () => {
    const content = removeWork(resume(), 0, false);
    expect(content.projects?.[0]).toEqual({ name: "Shop", entity: "Acme" });
    expect(ownProjects(content)).toEqual([0, 2, 3]);
    expect(validateResume(content)).toEqual([]);
  });

  it("removes the sections that become empty", () => {
    const content = removeWork(
      { work: [{ id: "w1" }], projects: [{ workId: "w1" }] },
      0,
      true,
    );
    expect(content.work).toBeUndefined();
    expect(content.projects).toBeUndefined();
  });
});

describe("moveProject", () => {
  it("moves a project to another entry, after its projects", () => {
    const content = moveProject(resume(), 2, "acme");
    expect(names(content)).toEqual(["Shop", "Bank", "Cart", "Blog", "Loans"]);
    expect(content.projects?.[3]).toEqual({ name: "Blog", workId: "acme", entity: "Acme" });
  });

  it("moves a project to own projects, keeping its entity", () => {
    const content = moveProject(resume(), 0, undefined);
    expect(names(content)).toEqual(["Bank", "Blog", "Cart", "Loans", "Shop"]);
    expect(content.projects?.[4]).toEqual({ name: "Shop", entity: "Acme" });
  });

  it("ignores an unknown work entry", () => {
    const start = resume();
    expect(moveProject(start, 0, "gone")).toBe(start);
  });
});

describe("sectionItemCount and sectionOfIssue", () => {
  it("count and flag projects of a work entry under work", () => {
    const content = resume();
    expect(sectionItemCount(content, "projects")).toBe(1);
    expect(sectionItemCount(content, "work")).toBe(2);
    expect(sectionItemCount(content, "skills")).toBe(0);
    expect(sectionOfIssue(content, "projects[0].url")).toBe("work");
    expect(sectionOfIssue(content, "projects[2].url")).toBe("projects");
    expect(sectionOfIssue(content, "projects")).toBe("projects");
    expect(sectionOfIssue(content, "basics.email")).toBe("basics");
  });
});
