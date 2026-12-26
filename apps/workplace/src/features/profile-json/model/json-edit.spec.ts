import { describe, expect, it } from "vitest";
import { applyPartJson, partToJson } from "./json-edit";
import { schemaAt } from "../../profile-data/model/schema";
import type { JsonResume, Path } from "../../profile-data/model/types";

const PHOTO = "data:image/png;base64,iVBORw0KGgo=";

const resume: JsonResume = {
  basics: { name: "Ann", image: PHOTO, profiles: [{ network: "GitHub", username: "ann" }] },
  skills: [{ keywords: ["ts"], name: "Web" }],
  work: [
    { id: "a1", name: "Acme", position: "Dev", startDate: "2020" },
    { id: "b1", name: "Beta" },
  ],
  projects: [
    { name: "Own 1" },
    { name: "Shop", workId: "a1", entity: "Acme" },
    { name: "Own 2" },
  ],
};

const read = (content: JsonResume, path: Path) => JSON.parse(partToJson(content, path));

const apply = (content: JsonResume, path: Path, value: unknown) => {
  const result = applyPartJson(content, path, JSON.stringify(value));
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result.content;
};

describe("partToJson", () => {
  it("prints a section with its fields in the order of the schema", () => {
    expect(partToJson(resume, ["skills"])).toBe(
      JSON.stringify([{ name: "Web", keywords: ["ts"] }], null, 2),
    );
  });

  it("offers every field of an empty item and of an empty section", () => {
    const blank = { name: "", level: "", keywords: [] };
    expect(read({ skills: [{}] }, ["skills", 0])).toEqual(blank);
    expect(read({}, ["skills"])).toEqual([blank]);
    expect(read({}, ["basics"]).location).toHaveProperty("city", "");
  });

  it("leaves out ids, links and an uploaded photo", () => {
    expect(read(resume, ["work", 1])).toEqual({ name: "Beta" });
    expect(read(resume, ["projects", 1])).toEqual({ name: "Shop" });
    expect(read(resume, ["basics"])).not.toHaveProperty("image");
    expect(read({ work: [{ id: "a1" }] }, ["work", 0])).not.toHaveProperty("id");
  });

  it("shows only the user's own projects in the projects section", () => {
    expect(read(resume, ["projects"])).toEqual([{ name: "Own 1" }, { name: "Own 2" }]);
  });
});

describe("applyPartJson", () => {
  it.each<Path>([["basics"], ["skills"], ["work"], ["projects"], ["work", 0], ["projects", 1], ["basics", "profiles", 0]])(
    "changes nothing when the text of %s is saved as it is",
    (...path) => {
      const result = applyPartJson(resume, path, partToJson(resume, path));
      expect(result).toEqual({ status: "ok", content: resume });
    },
  );

  it("points at a syntax error", () => {
    const text = '{\n  "name": "Web",\n  "level" "x"\n}';
    const result = applyPartJson(resume, ["skills", 0], text);
    expect(result).toMatchObject({ status: "syntax", line: 3, column: 11 });
    expect(applyPartJson(resume, ["skills"], "")).toMatchObject({ status: "syntax", line: 1, column: 1 });
    expect(applyPartJson(resume, ["skills"], " , ").status).toBe("syntax");
    expect(applyPartJson(resume, ["skills"], '[{"name": "a"}').status).toBe("syntax");
  });

  it.each([
    ["its name", '"skills": [{"name": "A"}, {"name": "B,]"}]'],
    ["its name and a comma", '"skills": [{"name": "A"}, {"name": "B,]"}],\n'],
    ["its name in braces", '{"skills": [{"name": "A"}, {"name": "B,]"}]}'],
    ["no brackets", '{"name": "A"},\n{"name": "B,]"}'],
    ["trailing commas", '[{"name": "A",}, {"name": "B,]"},],'],
  ])("takes a section with %s", (_case, text) => {
    const result = applyPartJson({}, ["skills"], text);
    expect(result).toEqual({
      status: "ok",
      content: { skills: [{ name: "A" }, { name: "B,]" }] },
    });
  });

  it("takes one item for a list, and basics with its name", () => {
    expect(apply({}, ["skills"], { name: "A" }).skills).toEqual([{ name: "A" }]);
    expect(applyPartJson({}, ["basics"], '"basics": {"name": "Ann"}')).toEqual({
      status: "ok",
      content: { basics: { name: "Ann" } },
    });
  });

  it.each([
    ["a named section", '"skills": [{"name": 5}]', "[0].name", "5"],
    ["items without brackets", '{"name": "A"}, {"name": 5}', "[1].name", "5"],
    ["one item", '{"name": 5}', "name", "5"],
    ["another section", '"work": []', "work", '"work"'],
  ])("points at the problem in %s", (_case, text, path, place) => {
    const result = applyPartJson(resume, ["skills"], text);
    if (result.status !== "invalid") throw new Error(result.status);
    expect(
      result.problems.map(({ path: at, range }) => [at, text.slice(range.from, range.to)]),
    ).toEqual([[path, place]]);
  });

  it("points at the syntax error of items without brackets, not at their comma", () => {
    expect(
      applyPartJson(resume, ["skills"], '{"name": "A"},\n{"name" "B"}'),
    ).toMatchObject({ status: "syntax", line: 2, column: 9 });
  });

  it("takes only one item in place of an item", () => {
    expect(applyPartJson(resume, ["skills", 0], '{"name": "A"}, {"name": "B"}').status).toBe("syntax");
  });

  it("reports values that do not fit the section, with their place", () => {
    const text = '[{"name": "Web", "salary": 1}, {"name": 5}]';
    const result = applyPartJson(resume, ["skills"], text);
    if (result.status !== "invalid") throw new Error(result.status);
    expect(
      result.problems.map(({ path, code, range }) => [path, code, text.slice(range.from, range.to)]),
    ).toEqual([
      ["[0].salary", "unknownField", '"salary"'],
      ["[1].name", "wrongType", "5"],
    ]);
  });

  it.each([["skills", {}], ["skills", ""], ["skills", null], ["basics", []]])(
    "refuses a value of another shape for %s",
    (section, value) => {
      expect(applyPartJson(resume, [section], JSON.stringify(value))).toMatchObject({
        status: "invalid",
        problems: [{ path: "", code: "wrongType" }],
      });
    },
  );

  it("drops empty fields and items, and an emptied section", () => {
    expect(apply({}, ["skills"], [{ name: "Web", level: "", keywords: [] }, {}]).skills).toEqual([
      { name: "Web" },
    ]);
    expect(apply(resume, ["skills"], []).skills).toBeUndefined();
  });

  it("keeps an uploaded photo unless another is given", () => {
    expect(apply(resume, ["basics"], { name: "Bea" }).basics).toEqual({ name: "Bea", image: PHOTO });
    const image = "https://example.com/a.png";
    expect(apply(resume, ["basics"], { image }).basics).toEqual({ image });
  });

  it("keeps the id of a work entry and renames the company in its projects", () => {
    const next = apply(resume, ["work", 0], { name: "Acme Ltd" });
    expect(next.work?.[0]).toEqual({ id: "a1", name: "Acme Ltd" });
    expect(next.projects?.[1]).toEqual({ name: "Shop", workId: "a1", entity: "Acme Ltd" });
  });

  it("keeps projects with a work entry pasted without its id", () => {
    const next = apply(resume, ["work"], [{ name: "New" }, { name: "acme", position: "Lead" }]);
    expect(next.work?.[1].id).toBe("a1");
    expect(next.work?.[0].id).toMatch(/^[a-z0-9]{10}$/);
    expect(next.projects?.[1]).toMatchObject({ workId: "a1", entity: "acme" });
  });

  it("gives a copied work entry its own id", () => {
    const [acme] = resume.work ?? [];
    const next = apply(resume, ["work"], [acme, acme]);
    expect(next.work?.[0].id).toBe("a1");
    expect(next.work?.[1].id).not.toBe("a1");
  });

  it("makes projects of a removed work entry the user's own", () => {
    const next = apply(resume, ["work"], [{ id: "b1", name: "Beta" }]);
    expect(next.projects?.[1]).toEqual({ name: "Shop", entity: "Acme" });
  });

  it("replaces the user's own projects around those of work entries", () => {
    const names = (own: unknown) => apply(resume, ["projects"], own).projects?.map((item) => item.name);
    expect(names([{ name: "X" }])).toEqual(["X", "Shop"]);
    expect(names([{ name: "X" }, { name: "Y" }, { name: "Z" }])).toEqual(["X", "Shop", "Y", "Z"]);
  });

  it("counts projects of work entries in the limit of projects", () => {
    const limit = schemaAt(["projects"])?.maxItems ?? 0;
    const own = Array.from({ length: limit }, (_, index) => ({ name: `P${index}` }));
    expect(applyPartJson(resume, ["projects"], JSON.stringify(own))).toMatchObject({
      status: "invalid",
      problems: [{ path: "", code: "tooMany", limit }],
    });
  });
});
