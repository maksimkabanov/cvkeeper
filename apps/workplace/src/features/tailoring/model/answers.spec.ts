import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { applyAnswers, commonAnswer, hasOpenAnswer, placesOf, type Answer } from "./answers";

const CONTENT = {
  work: [
    { id: "w1", name: "Globex", position: "Developer", highlights: ["Led releases"] },
    { name: "", highlights: [] },
  ],
  projects: [{ name: "Billing" }],
  skills: [{ name: "Backend", keywords: ["Go"] }],
} as JsonResume;

const keyOf = (label: string, content = CONTENT) => placesOf(content).find((place) => place.label === label)!.key;
const answer = (label: string, text: string, added = true): Answer => ({ place: keyOf(label), text, added });

describe("placesOf", () => {
  it("offers entries that have a name", () => {
    expect(placesOf(CONTENT).map(({ label }) => label)).toEqual(["Globex · Developer", "Billing", "Backend"]);
    expect(placesOf({})).toEqual([]);
  });

  it("offers no entry whose list is full, as it could not be saved", () => {
    const highlights = Array.from({ length: 30 }, (_, index) => `Item ${index}`);
    expect(placesOf({ work: [{ name: "Globex", highlights }] } as JsonResume)).toEqual([]);
  });
});

describe("applyAnswers", () => {
  it("adds the words of the person to the end of the list they chose", () => {
    const { content, count } = applyAnswers(CONTENT, {
      r1: answer("Globex · Developer", " Ran Kafka in production "),
      r2: answer("Billing", "Paid by card"),
      r3: answer("Backend", "Kafka"),
      r4: answer("Backend", "kafka"),
      r5: answer("Backend", "Not added yet", false),
    });

    expect(count).toBe(4);
    expect(content.work![0].highlights).toEqual(["Led releases", "Ran Kafka in production"]);
    expect(content.projects![0].highlights).toEqual(["Paid by card"]);
    expect(content.skills![0].keywords).toEqual(["Go", "Kafka"]);
    expect(CONTENT.work![0].highlights).toEqual(["Led releases"]);
  });

  it("puts nothing into another entry after the list was reordered", () => {
    const answers = { r1: answer("Globex · Developer", "Ran Kafka") };
    const reordered = { ...CONTENT, work: [{ name: "Initech" }, CONTENT.work![0]] } as JsonResume;

    expect(applyAnswers(reordered, answers)).toEqual({ content: reordered, count: 0 });
    // The person is asked for the place again instead of losing the text
    expect(hasOpenAnswer(reordered, answers)).toBe(true);
  });
});

describe("commonAnswer", () => {
  const common = { path: "/skills/0/keywords", keywords: ["Git", "HTML5"] };

  it("adds each skill to its group as a keyword of its own", () => {
    const taken = commonAnswer(placesOf(CONTENT), { common })!;

    const { content, count } = applyAnswers(CONTENT, { r1: taken, r2: answer("Backend", "git") });

    expect(count).toBe(2);
    expect(content.skills![0].keywords).toEqual(["Go", "Git", "HTML5"]);
    expect(hasOpenAnswer(CONTENT, { r1: taken })).toBe(false);
  });

  it.each([
    ["nothing is offered", undefined],
    ["the group is gone", { ...common, path: "/skills/4/keywords" }],
  ])("is nothing when %s", (_name, offered) => {
    expect(commonAnswer(placesOf(CONTENT), { common: offered })).toBeUndefined();
  });
});

describe("hasOpenAnswer", () => {
  it.each([
    { name: "nothing is typed", text: " ", added: false, open: false },
    { name: "a text is typed", text: "Kafka", added: false, open: true },
    { name: "the text is added", text: "Kafka", added: true, open: false },
    { name: "the text is too long for a keyword", text: "k".repeat(1000), added: true, open: true },
  ])("is $open when $name", ({ text, added, open }) => {
    expect(hasOpenAnswer(CONTENT, { r1: answer("Backend", text, added) })).toBe(open);
  });
});
