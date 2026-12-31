import { describe, expect, it } from "vitest";
import { comparisonAddress, readCompared, writeCompared } from "./comparison";

const readAgain = (compared: Parameters<typeof writeCompared>[0]) =>
  readCompared(new URLSearchParams(writeCompared(compared).toString()));

describe("the address of a comparison", () => {
  it.each([
    ["people alone", { employeeIds: ["a", "b"] }],
    ["technologies with signs", { employeeIds: ["a"], skills: ["C++", "C#", "CI/CD", "R&D"] }],
    ["no technologies left, which is not the same as none chosen", { employeeIds: ["a"], skills: [] }],
  ])("keeps %s", (_, compared) => {
    expect(readAgain(compared)).toEqual(compared);
  });

  it("leaves out what the api would refuse", () => {
    const many = Array.from({ length: 60 }, (_, index) => `id${index}`);
    const skills = ["--", "x".repeat(101), ...Array.from({ length: 25 }, (_, index) => `Skill ${index}`)];
    const read = readAgain({ employeeIds: ["id0", ...many], skills });
    expect(read.employeeIds).toEqual(many.slice(0, 50));
    expect(read.skills).toHaveLength(20);
    expect(read.skills?.[0]).toBe("Skill 0");
  });

  it("is of a page of the app", () => {
    expect(comparisonAddress({ employeeIds: ["a", "b"], skills: ["Go"] })).toBe("/employees/compare?people=a%2Cb&skill=Go");
  });
});
