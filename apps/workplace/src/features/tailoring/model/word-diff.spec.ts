import { describe, expect, it } from "vitest";
import { diffWords, type DiffPart } from "./word-diff";

const marked = (parts: DiffPart[]) => parts.map(({ text, changed }) => (changed ? `[${text}]` : text)).join("");

describe("diffWords", () => {
  it.each([
    ["a changed word", "Worked on services in Go", "Built services in Go", "[Worked on] services in Go", "[Built] services in Go"],
    ["added words", "Built Go services", "Built Go services with gRPC", "Built Go services", "Built Go services[ with gRPC]"],
    ["the same text", "Same text", "Same text", "Same text", "Same text"],
    ["a new text", "", "Kafka", "", "[Kafka]"],
  ])("marks %s", (_name, before, after, left, right) => {
    const diff = diffWords(before, after);
    expect(marked(diff.before)).toBe(left);
    expect(marked(diff.after)).toBe(right);
  });

  it("gives both texts back whole, line breaks included", () => {
    const before = "One  two\nthree";
    const after = "Zero two\n\nthree four";
    const diff = diffWords(before, after);
    expect(diff.before.map(({ text }) => text).join("")).toBe(before);
    expect(diff.after.map(({ text }) => text).join("")).toBe(after);
  });
});
