import { describe, expect, it } from "vitest";
import { logoSize } from "./logo";

describe("logoSize", () => {
  it.each([
    ["a wide one", [4800, 480], false, { width: 480, height: 48 }],
    ["a tall one", [1120, 1120], false, { width: 112, height: 112 }],
    ["a small one as it is", [100, 50], false, { width: 100, height: 50 }],
    ["a small drawing", [24, 24], true, { width: 112, height: 112 }],
    ["a line", [9600, 1], false, { width: 480, height: 1 }],
  ] as const)("fits %s", (_what, [width, height], mayGrow, size) => {
    expect(logoSize(width, height, mayGrow)).toEqual(size);
  });
});
