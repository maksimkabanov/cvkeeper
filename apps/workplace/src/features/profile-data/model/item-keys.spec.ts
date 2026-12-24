import { describe, expect, it } from "vitest";
import { followKeys } from "./item-keys";

const [a, b, c] = [{ name: "a" }, { name: "b" }, { name: "c" }];

describe("followKeys", () => {
  it.each([
    { name: "a move", before: [a, b, c], after: [c, a, b], keys: ["3", "1", "2"] },
    { name: "a removed item", before: [a, b, c], after: [a, c], keys: ["1", "3"] },
    { name: "an item put in between", before: [a, b], after: [a, c, b], keys: ["1", "new", "2"] },
    { name: "an edited item", before: [a, b, c], after: [a, { name: "B" }, c], keys: ["1", "2", "3"] },
    { name: "copies of all items", before: [a, b], after: [{ ...a }, { ...b }], keys: ["1", "2"] },
    // The row in which the list was pasted keeps the focus
    { name: "a text split in several", before: ["x", "", "y"], after: ["x", "p", "q", "y"], keys: ["1", "2", "new", "3"] },
    { name: "a removed one of equal texts", before: ["x", "x", "y"], after: ["x", "y"], keys: ["1", "3"] },
  ])("keeps the keys after $name", ({ before, after, keys }) => {
    expect(followKeys(before, after, ["1", "2", "3"].slice(0, before.length), () => "new")).toEqual(keys);
  });
});
