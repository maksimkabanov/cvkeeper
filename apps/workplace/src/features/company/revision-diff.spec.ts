import { describe, expect, it } from "vitest";
import { diffRevision } from "./revision-diff";

const acme = { id: "w1", name: "Acme", position: "Developer", startDate: "2020-01", highlights: ["Built it", "Ran it"] };
const globex = { id: "w2", name: "Globex", position: "Lead", startDate: "2022-05" };
const company = { basics: { name: "Ada", location: { city: "London" } }, work: [globex, acme] };

/** Changes in short: `work changed Acme: position Developer → Lead`. */
const inShort = (...args: Parameters<typeof diffRevision>) =>
  diffRevision(...args).flatMap(({ id, entries, reordered }) => [
    ...(reordered ? [`${id} reordered`] : []),
    ...entries.map(({ kind, entry, fields, undoes }) => {
      const texts = fields.map(({ path, before, after, base }) =>
        [path.slice(id.length + 1), before, "→", after, ...(base === undefined ? [] : [`(${base})`])].join(" "),
      );
      return `${id} ${kind} ${String(entry.name)}${undoes ? " undoes" : ""}${kind === "changed" ? `: ${texts.join("; ")}` : ""}`;
    }),
  ]);

describe("diffRevision", () => {
  it.each([
    ["nothing", company, []],
    ["blank fields only", { ...company, basics: { ...company.basics, label: " " }, awards: [] }, []],
    ["a field inside of another", { ...company, basics: { name: "Ada", location: { city: "Paris" } } }, [
      "basics changed Ada: location.city London → Paris",
    ]],
    ["an entry that also moved", { ...company, work: [{ ...acme, position: "Lead" }, globex] }, [
      "work reordered",
      "work changed Acme: position Developer → Lead",
    ]],
    ["an entry with another id, as after an import", { ...company, work: [{ ...globex, id: "x" }, { ...acme, id: "y" }] }, []],
    ["the name of a company", { ...company, work: [globex, { ...acme, name: "Acme Ltd" }] }, [
      "work changed Acme Ltd: name Acme → Acme Ltd",
    ]],
    ["an added and a removed entry", { ...company, work: [{ name: "Initech", startDate: "2024-01" }, globex] }, [
      "work added Initech",
      "work removed Acme",
    ]],
    ["lines of a list", { ...company, work: [globex, { ...acme, highlights: ["Built it"] }] }, [
      "work changed Acme: highlights Built it\nRan it → Built it",
    ]],
  ])("tells %s", (_case, employee, changes) => {
    expect(inShort(company, employee)).toEqual(changes);
  });

  it("tells two jobs at one company apart by their start", () => {
    const later = { ...acme, id: "w3", position: "Architect", startDate: "2023-01" };
    const before = { work: [acme, later] };
    // The first is gone, and the order of the rest tells nothing
    expect(inShort(before, { work: [{ ...later, id: "z", position: "Head" }] })).toEqual([
      "work changed Acme: position Architect → Head",
      "work removed Acme",
    ]);
  });

  it("names the job of a project instead of its id, and a renamed job once", () => {
    const project = { name: "Shop", workId: "w1", entity: "Acme" };
    const before = { ...company, projects: [project] };
    expect(inShort(before, { ...before, projects: [{ ...project, workId: "w2", entity: "Globex" }] })).toEqual([
      "projects changed Shop: entity Acme, Developer → Globex, Lead",
    ]);
    const renamed = { ...before, work: [globex, { ...acme, name: "Acme Ltd" }], projects: [{ ...project, entity: "Acme Ltd" }] };
    expect(inShort(before, renamed)).toEqual(["work changed Acme Ltd: name Acme → Acme Ltd"]);
  });

  describe("when the company has changed its version since", () => {
    it.each([
      ["what only the company changed", { ...company, basics: { ...company.basics, name: "Ada L." } }, company, [
        "basics changed Ada undoes: name Ada L. → Ada (Ada)",
      ]],
      ["what both changed", { ...company, basics: { ...company.basics, name: "Ada L." } }, { ...company, basics: { ...company.basics, name: "Ada B." } }, [
        "basics changed Ada B.: name Ada L. → Ada B. (Ada)",
      ]],
      ["the same change of both", { ...company, basics: { name: "Ada L." } }, { ...company, basics: { name: "Ada L." } }, []],
      ["an entry the company added", { ...company, work: [{ name: "Initech" }, ...company.work] }, company, [
        "work removed Initech undoes",
      ]],
      ["an entry the company removed", { ...company, work: [globex] }, company, ["work added Acme undoes"]],
      ["an entry the employee removed", company, { ...company, work: [globex] }, ["work removed Acme"]],
    ])("tells %s", (_case, now, employee, changes) => {
      expect(inShort(now, employee, company)).toEqual(changes);
    });
  });
});
