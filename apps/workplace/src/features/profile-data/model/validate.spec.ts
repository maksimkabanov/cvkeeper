import { describe, expect, it } from "vitest";
import { schemaAt, titleSchema } from "./schema";
import { stripUnknownFields, validateResume } from "./validate";

const codes = (value: unknown) =>
  validateResume(value).map(({ path, code }) => `${path}:${code}`);

describe("schemaAt", () => {
  it("reads limits the API publishes", () => {
    expect(schemaAt(["basics", "name"])?.maxLength).toBe(200);
    expect(schemaAt(["work"])?.maxItems).toBe(50);
    expect(schemaAt(["work", 3, "highlights"])?.maxItems).toBe(30);
    expect(schemaAt(["skills", 0, "keywords", 1])?.maxLength).toBe(100);
    expect(schemaAt(["basics", "location", "city"])?.maxLength).toBe(200);
    expect(titleSchema.maxLength).toBe(200);
  });

  it("knows no schema for a field outside JSON Resume", () => {
    expect(schemaAt(["work", 0, "salary"])).toBeUndefined();
  });
});

describe("validateResume", () => {
  it("accepts a valid document", () => {
    expect(
      codes({
        basics: {
          name: "Jane",
          email: "jane@example.com",
          url: "https://jane.dev",
          image: "data:image/png;base64,iVBORw0KGgo=",
          location: { countryCode: "es" },
          profiles: [{ network: "GitHub", url: "https://github.com/jane" }],
        },
        work: [{ name: "Acme", startDate: "2020-01", endDate: "2024" }],
        skills: [{ name: "Frontend", keywords: ["React", "TypeScript"] }],
        meta: { lastModified: "2024-05-12T10:00:00" },
      }),
    ).toEqual([]);
  });

  it("skips blank values, which are not sent", () => {
    expect(codes({ basics: { email: "", url: "  " }, work: [{}] })).toEqual([]);
  });

  it("reports fields outside the specification", () => {
    expect(codes({ foo: 1, work: [{ salary: 1 }] })).toEqual([
      "foo:unknownField",
      "work[0].salary:unknownField",
    ]);
  });

  it("reports values over the limits", () => {
    const issues = validateResume({
      basics: { name: "n".repeat(201) },
      work: Array.from({ length: 51 }, () => ({})),
    });
    expect(issues).toContainEqual({
      path: "basics.name",
      code: "tooLong",
      limit: 200,
    });
    expect(issues).toContainEqual({ path: "work", code: "tooMany", limit: 50 });
  });

  it("reports wrong types and null", () => {
    expect(
      codes({ basics: "Jane", work: {}, skills: [{ keywords: [1] }] }),
    ).toEqual([
      "basics:wrongType",
      "work:wrongType",
      "skills[0].keywords[0]:wrongType",
    ]);
    expect(codes({ basics: { name: null } })).toEqual(["basics.name:wrongType"]);
  });

  it("reports invalid formats", () => {
    expect(
      codes({
        basics: {
          email: "nope",
          url: "jane.dev",
          location: { countryCode: "ESP" },
        },
        work: [{ startDate: "May 2024", url: "javascript:alert(1)" }],
        meta: { lastModified: "yesterday" },
      }),
    ).toEqual([
      "basics.email:invalidEmail",
      "basics.url:invalidUrl",
      "basics.location.countryCode:invalidCountry",
      "work[0].startDate:invalidDate",
      "work[0].url:invalidUrl",
      "meta.lastModified:invalidDateTime",
    ]);
  });

  it("accepts a data URL only where the API allows an image", () => {
    const png = "data:image/png;base64,iVBORw0KGgo=";
    expect(codes({ basics: { image: png } })).toEqual([]);
    expect(codes({ basics: { url: png } })).toEqual([
      "basics.url:invalidImage",
    ]);
    expect(
      codes({ basics: { image: "data:image/svg+xml;base64,PHN2Zz4=" } }),
    ).toEqual(["basics.image:invalidImage"]);
  });
});

describe("stripUnknownFields", () => {
  it("drops fields outside JSON Resume at any depth and lists them", () => {
    const { value, removed } = stripUnknownFields({
      basics: { name: "Jane", age: 30 },
      work: [{ name: "Acme", technologies: ["Go"], projects: [] }],
      custom: true,
    });
    expect(value).toEqual({ basics: { name: "Jane" }, work: [{ name: "Acme" }] });
    expect(removed).toEqual([
      "basics.age",
      "work[0].technologies",
      "work[0].projects",
      "custom",
    ]);
  });
});
