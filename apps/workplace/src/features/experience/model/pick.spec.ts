import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { addPicked, mergeExperience, newOnly, offersOf } from "./pick";

const ACME = { id: "acme", name: "Acme", position: "Developer", startDate: "2020-03" };
const GLOBEX = { id: "globex", name: "Globex", startDate: "2017-01", endDate: "2020-02" };

/** What is offered, as a person reads it. */
const read = (source: JsonResume, into: JsonResume) =>
  offersOf(source, into).map(({ section, item, held, parts }) => ({
    what: `${section}: ${String(item.name ?? item.institution ?? item.language)}`,
    held,
    parts: parts.map((part) => (part.kind === "point" ? part.text : part.names.join(", "))),
  }));

const everything = (source: JsonResume, into: JsonResume) =>
  Object.fromEntries(offersOf(source, into).map(({ key, parts }) => [key, parts.map((part) => part.key)]));

describe("offersOf", () => {
  it.each([
    ["the same month", "Acme", "2020-03"],
    ["another case and a year alone", " acme ", "2020"],
    ["no date", "ACME", undefined],
  ])("offers only what is missing in the same job: %s", (_what, name, startDate) => {
    const source = { work: [{ ...ACME, highlights: ["Led a team.", "Cut costs"], keywords: ["React.js", "Kafka"] }] };
    const into = { work: [{ id: "x", name, startDate, highlights: ["led a team"], keywords: ["reactjs"] }] };
    expect(read(source, into)).toEqual([{ what: "work: Acme", held: true, parts: ["Cut costs", "Kafka"] }]);
  });

  it("takes another time in the same company for another job", () => {
    const source = { work: [ACME, { ...ACME, id: "again", startDate: "2024-01" }] };
    expect(read(source, { work: [ACME] })).toEqual([{ what: "work: Acme", held: false, parts: [] }]);
  });

  it("offers nothing the other document has whole", () => {
    const content = {
      work: [{ ...ACME, highlights: ["Led"] }],
      education: [{ institution: "MIT", startDate: "2010" }],
      languages: [{ language: "English", fluency: "C1" }],
      references: [{ reference: "Great to work with" }],
    };
    expect(offersOf(content, content)).toEqual([]);
  });

  it("ticks new entries, and nothing in those that are there", () => {
    const source = { work: [{ ...ACME, highlights: ["Led"] }, { ...GLOBEX, highlights: ["Built", "Ran"] }] };
    expect(newOnly(offersOf(source, { work: [ACME] }))).toEqual({ "work/1": ["0", "1"] });
  });
});

describe("addPicked", () => {
  it("copies only the chosen points, and the technologies of a new job", () => {
    const source = { work: [{ ...ACME, highlights: ["One", "Two"], keywords: ["Go"] }] };
    expect(addPicked({}, source, { "work/0": ["1"] })).toEqual({
      content: { work: [{ ...ACME, highlights: ["Two"], keywords: ["Go"] }] },
      left: 0,
    });
  });

  it("puts points into the job that is there and leaves its own words", () => {
    const source = { work: [{ ...ACME, position: "Engineer", highlights: ["One", "Two"] }] };
    const into = { basics: { name: "Ann" }, work: [{ ...ACME, id: "mine", highlights: ["Mine"] }] };
    expect(addPicked(into, source, { "work/0": ["0"] }).content).toEqual({
      basics: { name: "Ann" },
      work: [{ ...ACME, id: "mine", highlights: ["Mine", "One"] }],
    });
  });

  it.each([
    ["newest first", ["2022", "2015"], ["2022", "2018", "2015"]],
    ["oldest first", ["2015", "2022"], ["2015", "2018", "2022"]],
    ["one job, a newer one", ["2015"], ["2018", "2015"]],
    ["nothing", [], ["2018"]],
  ])("keeps the order of the resume: %s", (_what, before, after) => {
    const jobs = (years: string[]) => years.map((startDate) => ({ id: `y${startDate}`, name: startDate, startDate }));
    const source = { work: jobs(["2018"]) };
    const { work } = addPicked({ work: jobs(before) }, source, everything(source, { work: jobs(before) })).content;
    expect(work?.map(({ startDate }) => startDate)).toEqual(after);
  });

  it("keeps projects at their job, whatever its id is there", () => {
    const source = {
      work: [ACME, GLOBEX],
      projects: [
        { name: "Billing", workId: "acme", entity: "Acme" },
        { name: "Search", workId: "globex", entity: "Globex" },
      ],
    };
    const into = { work: [{ ...ACME, id: "mine", name: "ACME" }] };
    const { projects } = addPicked(into, source, { "projects/0": [], "projects/1": [] }).content;
    expect(projects).toEqual([
      { name: "Billing", workId: "mine", entity: "ACME" },
      // Its job was not chosen
      { name: "Search", entity: "Globex" },
    ]);
  });

  it("gives a job another id when its own is taken", () => {
    const source = { work: [GLOBEX], projects: [{ name: "Search", workId: "globex" }] };
    const into = { work: [{ ...ACME, id: "globex" }] };
    const { work, projects } = addPicked(into, source, everything(source, into)).content;
    expect(new Set(work?.map(({ id }) => id)).size).toBe(2);
    expect(projects?.[0].workId).toBe(work?.find(({ name }) => name === "Globex")?.id);
  });

  it("adds no more than the api takes, and says how much was left", () => {
    const source = { work: [{ ...ACME, highlights: ["2", "3"] }, GLOBEX] };
    const into = { work: [{ ...ACME, highlights: ["1"] }] };
    const { content, left } = addPicked(into, source, everything(source, into), (path) => (path.length === 1 ? 1 : 2));
    expect(content.work).toEqual([{ ...ACME, highlights: ["1", "2"] }]);
    expect(left).toBe(2);
  });
});

describe("mergeExperience", () => {
  it("has every job once with the points of all profiles", () => {
    const profiles = [
      { basics: { name: "Ann" }, work: [{ ...ACME, highlights: ["One"] }] },
      { work: [{ ...ACME, id: "other", highlights: ["one.", "Two"] }, GLOBEX] },
    ];
    expect(mergeExperience(profiles)).toEqual({ work: [{ ...ACME, highlights: ["One", "Two"] }, GLOBEX] });
  });
});
