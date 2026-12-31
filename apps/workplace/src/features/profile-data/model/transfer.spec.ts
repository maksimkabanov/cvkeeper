import { describe, expect, it } from "vitest";
import { parseResumeFile, resumeFile } from "../../profile-json/model/files";
import { foldPaths, importDocument, titleForImport } from "./transfer";

describe("parseResumeFile", () => {
  it("rejects text that is not JSON or not an object", () => {
    expect(parseResumeFile("{ nope")).toEqual({ status: "invalidJson" });
    expect(parseResumeFile("[1, 2]")).toEqual({ status: "notObject" });
  });

  it("drops unknown fields and blanks, lists them, and links projects to work", () => {
    const result = parseResumeFile(
      JSON.stringify({
        basics: { name: "Jane", phone: null, age: 30 },
        work: [{ name: "Acme", accomplishments: "x" }],
        projects: [{ name: "Shop", entity: "acme" }],
      }),
    );
    if (result.status !== "ok") throw new Error(result.status);
    const id = result.content.work?.[0].id;
    expect(id).toEqual(expect.any(String));
    expect(result).toEqual({
      status: "ok",
      content: {
        basics: { name: "Jane" },
        work: [{ name: "Acme", id }],
        projects: [{ name: "Shop", entity: "Acme", workId: id }],
      },
      removed: ["basics.age", "work[0].accomplishments"],
      repairs: [],
      linked: 1,
    });
  });

  it("imports a file from another tool, fixing what it can and leaving out the rest", () => {
    const result = parseResumeFile(
      JSON.stringify({
        id: "d8225f73",
        basics: { name: "Jane", email: "nope", url: "github.com/jane" },
        work: [
          {
            id: "1",
            name: "Acme",
            startDate: "Apr 2022",
            endDate: "Present",
            technologies: ["React"],
          },
          { id: "2", name: "Globex", startDate: "03/04/2020", endDate: "sometime" },
        ],
      }),
    );
    expect(result).toEqual({
      status: "ok",
      content: {
        basics: { name: "Jane", url: "https://github.com/jane" },
        work: [
          { id: "1", name: "Acme", startDate: "2022-04", keywords: ["React"] },
          { id: "2", name: "Globex", startDate: "2020" },
        ],
      },
      removed: ["id"],
      repairs: [
        { path: "work[0].technologies", kind: "renamed", to: "work[0].keywords" },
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
    });
  });
});

describe("importDocument", () => {
  it("leaves out the address of a photo, which only the account it was copied from has", () => {
    const image = "/api/photos/0b1f5c52-3c0e-4c39-9a4e-0d8b6a1f7a11";
    const { content, repairs } = importDocument({ basics: { name: "Jane", image } });
    expect(content).toEqual({ basics: { name: "Jane" } });
    expect(repairs).toEqual([{ path: "basics.image", kind: "dropped", code: "invalidImage", from: image }]);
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
    });
  });
});

describe("titleForImport", () => {
  it("suggests the file name, else the fallback", () => {
    expect(titleForImport("backend-cv.JSON", "New profile")).toBe("backend-cv");
    expect(titleForImport(".json", "New profile")).toBe("New profile");
    expect(titleForImport(`${"x".repeat(300)}.json`, "New profile")).toHaveLength(200);
  });
});
