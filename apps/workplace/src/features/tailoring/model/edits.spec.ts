import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { applyEdits, editsBySection, evidenceOf, hasOpenDraft, isOutdated, projectOf, type Decisions, type Drafts, type Edit } from "./edits";

const CONTENT = {
  basics: { name: "Jane", summary: "Developer" },
  work: [
    { name: "Globex", highlights: ["Worked on Go", "Led releases"] },
    { name: "Initech", keywords: ["Go"] },
  ],
} as JsonResume;

const edit = (values: Partial<Edit>) =>
  ({
    kind: "REPLACE",
    path: "/work/0/highlights/0",
    before: "Worked on Go",
    text: "Built Go services",
    requirementIds: [],
    evidence: [],
    reason: "",
    ...values,
  }) as Edit;
const keyword = (text: string, path = "/work/1/keywords") =>
  edit({ kind: "ADD_KEYWORD" as Edit["kind"], path, before: null, text });
const accepted = (...texts: string[]): Decisions =>
  Object.fromEntries(texts.map((text, index) => [index, { accepted: true, text }]));

describe("hasOpenDraft", () => {
  it.each<{ name: string; drafts: Drafts; open: boolean }>([
    { name: "nothing is typed", drafts: {}, open: false },
    { name: "a text is typed", drafts: { 0: "Built" }, open: true },
    { name: "the field was emptied", drafts: { 0: "" }, open: true },
    { name: "its edit is out of date", drafts: { 1: "Built" }, open: false },
  ])("is $open when $name", ({ drafts, open }) => {
    const edits = [edit({}), edit({ before: "An older text" })];
    expect(hasOpenDraft(CONTENT, edits, drafts, true)).toBe(open);
  });
});

describe("applyEdits", () => {
  it("changes only what was accepted, with the text the user made of it", () => {
    const edits = [edit({}), edit({ path: "/basics/summary", before: "Developer", text: "Engineer" }), keyword("gRPC")];

    const { content, count } = applyEdits(
      CONTENT,
      edits,
      { 0: { accepted: true, text: " Built Go APIs " }, 1: { accepted: false } },
      false,
    );

    expect(count).toBe(1);
    expect(content).toEqual({
      ...CONTENT,
      work: [{ name: "Globex", highlights: ["Built Go APIs", "Led releases"] }, CONTENT.work![1]],
    });
    expect(CONTENT.work![0].highlights![0]).toBe("Worked on Go");
  });

  it("adds keywords to a list, a new one too, but none twice", () => {
    const edits = [keyword("gRPC"), keyword("GRPC"), keyword("Kafka", "/work/0/keywords")];

    const { content, count } = applyEdits(CONTENT, edits, accepted("gRPC", "GRPC", "Kafka"), false);

    expect(count).toBe(2);
    expect(content.work!.map(({ keywords }) => keywords)).toEqual([["Kafka"], ["Go", "gRPC"]]);
  });

  it("leaves out an accepted edit that is outdated", () => {
    const { content, count } = applyEdits(CONTENT, [edit({ before: "Older text" })], accepted("New"), true);

    expect(count).toBe(0);
    expect(content).toEqual(CONTENT);
  });
});

describe("isOutdated", () => {
  it.each([
    ["a text that is still there", edit({}), true, false],
    ["a text that was changed", edit({ before: "Older text" }), true, true],
    ["a text of an entry that is gone", edit({ path: "/work/5/summary" }), true, true],
    ["a keyword while nothing was saved", keyword("gRPC"), false, false],
    // The entries may have been put in another order: the list would be of another job
    ["a keyword after a save", keyword("gRPC"), true, true],
    ["a keyword that is there already", keyword("go"), false, true],
  ])("%s", (_name, item, changed, outdated) => {
    expect(isOutdated(CONTENT, item, changed)).toBe(outdated);
  });
});

it("groups the edits by section and keeps their places in the list", () => {
  const edits = [edit({}), edit({ path: "/basics/summary" }), keyword("gRPC")];

  const groups = editsBySection(edits, ["basics", "work", "skills"]);

  expect(groups.map(({ section, items }) => [section, items.map(({ index }) => index)])).toEqual([
    ["basics", [1]],
    ["work", [0, 2]],
  ]);
});

it("shows the evidence as texts, once, without the text that is replaced", () => {
  const evidence = ["/work/0/highlights/0", "/work/0/highlights/1", "/work/0", "/work/0/name", "/work/1/keywords", "/gone/1"];

  expect(evidenceOf(CONTENT, edit({ evidence }))).toEqual(["Led releases", "Globex", "Go"]);
});

it.each([
  ["Engineer", "Acme", 100, "Engineer, Acme"],
  ["Engineer", "", 100, "Engineer"],
  ["Engineer", "Acme", 9, "Engineer"],
])("names the vacancy %s of %s", (title, company, max, text) => {
  expect(projectOf({ title, company, language: "en", requirements: [] }, max)).toBe(text);
});
