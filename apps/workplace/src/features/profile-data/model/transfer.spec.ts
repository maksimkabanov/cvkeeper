import { describe, expect, it } from "vitest";
import { foldPaths, parseResumeFile, resumeFile, titleForImport } from "./transfer";

describe("parseResumeFile", () => {
  it("rejects text that is not JSON or not an object", () => {
    expect(parseResumeFile("{ nope")).toEqual({ status: "invalidJson" });
    expect(parseResumeFile("[1, 2]")).toEqual({ status: "notObject" });
  });

  it("drops unknown fields and blanks, and lists what was dropped", () => {
    const result = parseResumeFile(
      JSON.stringify({
        basics: { name: "Jane", phone: null, age: 30 },
        work: [{ name: "Acme", accomplishments: "x" }],
      }),
    );
    expect(result).toEqual({
      status: "ok",
      content: { basics: { name: "Jane" }, work: [{ name: "Acme", id: expect.any(String) }] },
      removed: ["basics.age", "work[0].accomplishments"],
      repairs: [],
      linked: 0,
      hoisted: [],
    });
  });

  it("keeps the technologies of work entries and projects as keywords", () => {
    const result = parseResumeFile(
      JSON.stringify({
        work: [{ id: "w1", name: "Acme", technologies: ["React", "Redux"] }],
        projects: [{ name: "Shop", workId: "w1", technologies: ["Angular"] }],
      }),
    );
    expect(result).toEqual({
      status: "ok",
      content: {
        work: [{ id: "w1", name: "Acme", keywords: ["React", "Redux"] }],
        projects: [{ name: "Shop", workId: "w1", entity: "Acme", keywords: ["Angular"] }],
      },
      removed: [],
      repairs: [
        { path: "work[0].technologies", kind: "renamed", to: "work[0].keywords" },
        { path: "projects[0].technologies", kind: "renamed", to: "projects[0].keywords" },
      ],
      linked: 0,
      hoisted: [],
    });
  });

  it("imports a file from another tool, fixing what it can and leaving out the rest", () => {
    const result = parseResumeFile(
      JSON.stringify({
        id: "d8225f73",
        basics: { name: "Jane", email: "nope", url: "github.com/jane" },
        work: [
          { id: "1", name: "Acme", startDate: "Apr 2022", endDate: "Present", technologies: [] },
          { id: "2", name: "Globex", startDate: "03/04/2020", endDate: "sometime" },
        ],
      }),
    );
    expect(result).toEqual({
      status: "ok",
      content: {
        basics: { name: "Jane", url: "https://github.com/jane" },
        work: [
          { id: "1", name: "Acme", startDate: "2022-04" },
          { id: "2", name: "Globex", startDate: "2020" },
        ],
      },
      removed: ["id"],
      repairs: [
        { path: "basics.email", kind: "dropped", code: "invalidEmail", from: "nope" },
        {
          path: "basics.url",
          kind: "fixed",
          from: "github.com/jane",
          to: "https://github.com/jane",
        },
        { path: "work[0].startDate", kind: "fixed", from: "Apr 2022", to: "2022-04" },
        { path: "work[0].endDate", kind: "dropped", code: "invalidDate", from: "Present" },
        { path: "work[1].startDate", kind: "yearOnly", from: "03/04/2020", to: "2020" },
        { path: "work[1].endDate", kind: "dropped", code: "invalidDate", from: "sometime" },
      ],
      linked: 0,
      hoisted: [],
    });
  });
});

describe("foldPaths", () => {
  it("lists a field of every item once, with a count", () => {
    expect(foldPaths(["id", "work[0].id", "work[1].id", "work[1].projects[2].id"])).toEqual([
      { path: "id", count: 1 },
      { path: "work[].id", count: 2 },
      { path: "work[].projects[].id", count: 1 },
    ]);
  });
});

describe("resumeFile", () => {
  it("exports the cleaned document under a safe file name", () => {
    const { fileName, text } = resumeFile("Backend / CV: 2024", {
      basics: { name: "Jane", email: "" },
    });
    expect(fileName).toBe("Backend-CV-2024.json");
    expect(JSON.parse(text)).toEqual({ basics: { name: "Jane" } });
  });

  it("round-trips through import", () => {
    const content = {
      basics: { name: "Jane" },
      skills: [{ name: "Frontend", keywords: ["React"] }],
    };
    expect(parseResumeFile(resumeFile("CV", content).text)).toEqual({
      status: "ok",
      content,
      removed: [],
      repairs: [],
      linked: 0,
      hoisted: [],
    });
  });

  it("links the projects of a file from another tool to work by company name", () => {
    const result = parseResumeFile(
      JSON.stringify({
        work: [{ name: "Acme" }],
        projects: [
          { name: "Shop", entity: " acme " },
          { name: "Blog", entity: "Open Source" },
        ],
      }),
    );
    if (result.status !== "ok") throw new Error(result.status);
    const id = result.content.work?.[0].id;
    expect(id).toEqual(expect.any(String));
    expect(result.content.projects).toEqual([
      { name: "Shop", entity: "Acme", workId: id },
      { name: "Blog", entity: "Open Source" },
    ]);
    expect(result.linked).toBe(1);
  });

  it("keeps the links of a cvkeeper export and drops a broken one", () => {
    const result = parseResumeFile(
      JSON.stringify({
        work: [{ id: "w1", name: "Acme" }],
        projects: [
          { name: "Shop", workId: "w1", entity: "Acme" },
          { name: "Bank", workId: "gone", entity: "Globex" },
          { name: "Blog", entity: "Acme" },
        ],
      }),
    );
    if (result.status !== "ok") throw new Error(result.status);
    expect(result.content.projects).toEqual([
      { name: "Shop", workId: "w1", entity: "Acme" },
      { name: "Bank", entity: "Globex" },
      { name: "Blog", entity: "Acme" },
    ]);
    expect(result.linked).toBe(0);
  });
});

describe("titleForImport", () => {
  it("uses the name and role, else the file name", () => {
    expect(
      titleForImport("cv.json", { basics: { name: "Jane", label: "Dev" } }),
    ).toBe("Jane — Dev");
    expect(titleForImport("backend-cv.JSON", {})).toBe("backend-cv");
  });

  it("keeps projects other tools nest in work entries, with technologies as keywords", () => {
    const acme = "6f1c2a4e-8b3d-4c5e-9f70-1a2b3c4d5e6f";
    const result = parseResumeFile(
      JSON.stringify({
        work: [
          {
            id: acme,
            name: "Acme",
            projects: [{ id: "p1", name: "Shop", technologies: ["React", "Redux"] }],
          },
          { name: "Globex" },
        ],
        projects: [{ name: "Blog" }],
      }),
    );
    if (result.status !== "ok") throw new Error(result.status);
    expect(result.content.work?.[0]).toEqual({ id: acme, name: "Acme" });
    expect(result.content.projects).toEqual([
      { name: "Blog" },
      { name: "Shop", keywords: ["React", "Redux"], workId: acme, entity: "Acme" },
    ]);
    expect(result.hoisted).toEqual([{ path: "work[0].projects[0]", name: "Shop", company: "Acme" }]);
    expect(result.removed).toEqual(["projects[1].id"]);
    expect(result.repairs).toEqual([
      { path: "projects[1].technologies", kind: "renamed", to: "projects[1].keywords" },
    ]);
  });

  it("still links other projects by name when a file's work entries had no ids", () => {
    const result = parseResumeFile(
      JSON.stringify({
        work: [{ name: "Acme", projects: [{ name: "Shop" }] }, { name: "Globex" }],
        projects: [{ name: "Bank", entity: "Globex" }],
      }),
    );
    if (result.status !== "ok") throw new Error(result.status);
    const [acme, globex] = result.content.work?.map((item) => item.id) ?? [];
    expect(result.content.projects).toEqual([
      { name: "Bank", entity: "Globex", workId: globex },
      { name: "Shop", workId: acme, entity: "Acme" },
    ]);
    expect(result.linked).toBe(1);
    expect(result.hoisted).toHaveLength(1);
  });
});
