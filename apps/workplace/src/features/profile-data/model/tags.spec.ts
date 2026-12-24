import { describe, expect, it } from "vitest";
import { insertTags } from "./tags";

describe("insertTags", () => {
  const limits = { maxTags: 4, maxLength: 5 };
  it.each([
    { name: "puts an edited tag back in its place", added: ["B"], place: 1, tags: ["a", "B", "c"], refused: [] },
    { name: "keeps the order of several", added: ["x", "y"], place: 1, tags: ["a", "x", "y", "c"], refused: [] },
    { name: "adds to the end of a list that got shorter", added: ["x"], place: 9, tags: ["a", "c", "x"], refused: [] },
    { name: "gives back a duplicate", added: ["x", "A"], place: 2, tags: ["a", "c", "x"], refused: ["A"] },
    { name: "gives back a long tag", added: ["toolong", "x"], place: 2, tags: ["a", "c", "x"], refused: ["toolong"] },
    { name: "gives back what is over the limit", added: ["x", "y", "z"], place: 2, tags: ["a", "c", "x", "y"], refused: ["z"] },
  ])("$name", ({ added, place, tags, refused }) => {
    expect(insertTags(["a", "c"], added, place, limits)).toMatchObject({ tags, refused });
  });
});
