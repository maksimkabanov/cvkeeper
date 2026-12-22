import { describe, expect, it } from "vitest";
import { allowanceLevel, needsPreviewHint } from "./allowance";

const left = (remaining: number) => ({ limit: 20, days: 30, remaining });

describe("allowanceLevel", () => {
  it.each([
    [20, undefined],
    [6, undefined],
    [5, "low"],
    [3, "low"],
    [2, "last"],
    [1, "last"],
    [0, "none"],
  ])("with %i left is %s", (remaining, level) => {
    expect(allowanceLevel(left(remaining))).toBe(level);
  });
});

describe("needsPreviewHint", () => {
  it("is for the first three PDFs", () => {
    expect([20, 18, 17].map((remaining) => needsPreviewHint(left(remaining)))).toEqual([
      true,
      true,
      false,
    ]);
  });
});
