import { describe, expect, it } from "vitest";
import { repairResume } from "./repair";
import { parsePath, pathKey } from "./types";

describe("parsePath", () => {
  it("reverses pathKey", () => {
    const path = ["work", 2, "highlights", 0];
    expect(parsePath(pathKey(path))).toEqual(path);
    expect(parsePath("basics.location.city")).toEqual(["basics", "location", "city"]);
  });
});

describe("repairResume", () => {
  it("leaves a valid document alone", () => {
    const content = { basics: { name: "Jane" }, work: [{ startDate: "2022-04" }] };
    expect(repairResume(content)).toEqual({ content, repairs: [] });
  });

  it("cuts long texts and long lists to their limits", () => {
    const { content, repairs } = repairResume({
      basics: { name: `${"n".repeat(199)} tail` },
      work: [{ highlights: Array.from({ length: 60 }, (_, index) => `h${index}`) }],
    });
    expect(content.basics?.name).toBe("n".repeat(199));
    expect(repairs).toContainEqual({ path: "basics.name", kind: "truncated", limit: 200 });
    const limited = repairs.find((repair) => repair.kind === "limited");
    expect(limited?.path).toBe("work[0].highlights");
    expect(content.work?.[0].highlights).toHaveLength(
      limited?.kind === "limited" ? limited.limit : -1,
    );
  });

  it("does not take a start date for an ongoing one", () => {
    const { content, repairs } = repairResume({ work: [{ startDate: "Present" }] });
    expect(content.work?.[0].startDate).toBeUndefined();
    expect(repairs).toEqual([
      { path: "work[0].startDate", kind: "dropped", code: "invalidDate", from: "Present" },
    ]);
  });

  it("leaves out values of the wrong type", () => {
    const { content, repairs } = repairResume({
      basics: { name: 42 },
    } as unknown as Parameters<typeof repairResume>[0]);
    expect(content.basics?.name).toBeUndefined();
    expect(repairs).toEqual([{ path: "basics.name", kind: "dropped", code: "wrongType" }]);
  });
});
