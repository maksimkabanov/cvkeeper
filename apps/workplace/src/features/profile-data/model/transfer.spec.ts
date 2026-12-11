import { describe, expect, it } from "vitest";
import { parseResumeFile, resumeFile, titleForImport } from "./transfer";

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
      content: { basics: { name: "Jane" }, work: [{ name: "Acme" }] },
      removed: ["basics.age", "work[0].accomplishments"],
    });
  });

  it("returns issues for values the API would reject", () => {
    const result = parseResumeFile(
      JSON.stringify({ basics: { email: "nope", name: "n".repeat(201) } }),
    );
    expect(result).toMatchObject({
      status: "invalid",
      issues: [
        { path: "basics.email", code: "invalidEmail" },
        { path: "basics.name", code: "tooLong", limit: 200 },
      ],
    });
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
    });
  });
});

describe("titleForImport", () => {
  it("uses the name and role, else the file name", () => {
    expect(
      titleForImport("cv.json", { basics: { name: "Jane", label: "Dev" } }),
    ).toBe("Jane — Dev");
    expect(titleForImport("backend-cv.JSON", {})).toBe("backend-cv");
  });
});
