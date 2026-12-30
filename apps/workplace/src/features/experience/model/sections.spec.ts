import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { experienceOf } from "./sections";

const ACME = { id: "acme", name: "Acme", position: "Developer", startDate: "2020-03" };

describe("experienceOf", () => {
  it("leaves out whose it is, the skills and blank entries", () => {
    const resume: JsonResume = {
      $schema: "https://example.com/schema.json",
      basics: { name: "Ann", email: "ann@example.com" },
      work: [ACME, { id: "blank" }],
      skills: [{ name: "Web", keywords: ["CSS"] }],
      meta: { version: "v1" },
    };
    expect(experienceOf(resume)).toEqual({ work: [ACME] });
  });
});
