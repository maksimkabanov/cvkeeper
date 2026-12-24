import { describe, expect, it } from "vitest";
import { hasPlan, limitLines } from "./held-plan";

describe("hasPlan", () => {
  it.each([
    ["FREE", "PLUS", false],
    ["PLUS", "PLUS", true],
    ["PLUS", "AI", false],
    ["AI", "PLUS", true],
  ] as const)("%s covers %s: %s", (held, plan, covered) => {
    expect(hasPlan(held, plan)).toBe(covered);
  });
});

describe("limitLines", () => {
  it("tells a limit of a day from one of a month, and shows more profiles than Free allows", () => {
    const month = { limit: 3, days: 30, remaining: 1 };
    const lines = limitLines({
      limits: {
        profiles: { limit: 10, used: 12 },
        links: { limit: 5, used: 0 },
        parses: month,
        prints: { limit: 20, days: 1, remaining: 7 },
        aiActions: month,
      },
    });
    expect(lines.map(({ metric, key }) => [metric, key])).toEqual([
      ["profiles", "used"],
      ["links", "used"],
      ["prints", "leftToday"],
      ["parses", "left"],
      ["aiActions", "left"],
    ]);
    expect(lines[0]?.values).toEqual({ used: 12, limit: 10 });
  });
});
