import { describe, expect, it } from "vitest";
import { asksForImport, endedOf, linesOf, type Results } from "./results";

const job = (id: string, status: "QUEUED" | "RUNNING" | "DONE" | "FAILED", employee: string | null = null) => ({
  id,
  status,
  profile: { id: `p-${id}`, title: `CV ${id}`, employee },
});
const PERSON = { uploads: "/up" };
const MANAGER = { uploads: "/up", tailorMany: "/many" };
const shown = (results: Partial<Results>, routes: Parameters<typeof linesOf>[1] = PERSON) =>
  linesOf({ tailorings: [], ...results }, routes).map(({ key, state, to }) => `${key} ${state} ${to}`);

describe("results that wait", () => {
  it.each<[string, Partial<Results>, Parameters<typeof linesOf>[1], string[]]>([
    ["nothing", {}, PERSON, []],
    ["a file that was not read", { import: { id: "f", status: "FAILED" } }, PERSON, ["import failed /profiles"]],
    [
      "edits of a person, each with its profile",
      { tailorings: [job("a", "QUEUED"), job("b", "DONE")] },
      PERSON,
      ["a active /profiles/p-a/tailor", "b ready /profiles/p-b/tailor"],
    ],
    ["one edit of a manager", { tailorings: [job("a", "DONE")] }, MANAGER, ["a ready /profiles/p-a/tailor"]],
    [
      "many edits of a manager together, while one of them goes on",
      { tailorings: [job("a", "DONE"), job("b", "RUNNING")] },
      MANAGER,
      ["tailorings active /many"],
    ],
    [
      "letters beside edits",
      { tailorings: [job("a", "DONE")], letters: [job("b", "RUNNING")] },
      PERSON,
      ["a ready /profiles/p-a/tailor", "b active /profiles/p-b/letter"],
    ],
    ["what was picked from the history", { pick: { id: "k", status: "DONE" } }, PERSON, ["k ready /experience/pick"]],
    ["files being read", { uploads: { reading: 1, ready: 2, failed: 1 } }, MANAGER, ["uploads active /up"]],
    ["files to decide on", { uploads: { reading: 0, ready: 2, failed: 1 } }, MANAGER, ["uploads ready /up"]],
    ["files that were not read", { uploads: { reading: 0, ready: 0, failed: 2 } }, MANAGER, ["uploads failed /up"]],
    ["no files left", { uploads: { reading: 0, ready: 0, failed: 0 } }, MANAGER, []],
  ])("leads to %s", (_name, results, routes, lines) => {
    expect(shown(results, routes)).toEqual(lines);
  });

  it("names the employee before the title", () => {
    const lines = linesOf({ tailorings: [job("a", "DONE", "Ada"), job("b", "DONE")] }, PERSON);
    expect(lines.map(({ name }) => name)).toEqual(["Ada", "CV b"]);
  });

  it("tells once about what has ended, and not on its own page", () => {
    const before = linesOf({ tailorings: [job("a", "RUNNING"), job("b", "DONE")] }, PERSON);
    const now = linesOf({ tailorings: [job("a", "DONE"), job("b", "DONE")] }, PERSON);
    expect(endedOf(before, now, "/links").map(({ key }) => key)).toEqual(["a"]);
    expect(endedOf(before, now, "/profiles/p-a/tailor")).toEqual([]);
    expect(endedOf(now, now, "/links")).toEqual([]);
    expect(endedOf([], now, "/links")).toEqual([]);
  });

  it("opens the reading only when the menu has led to it", () => {
    const [line] = linesOf({ tailorings: [], import: { id: "f", status: "DONE" } }, PERSON);
    expect(asksForImport(line?.opens)).toBe(true);
    expect(asksForImport(null)).toBe(false);
    expect(asksForImport({ ids: [] })).toBe(false);
  });
});
