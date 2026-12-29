import { describe, expect, it } from "vitest";
import { fillEntry, holdsSkill, putSkills } from "./pick";

const LIMITS = { entries: 3, keywords: 3 };

describe("putSkills", () => {
  it("adds to the entry of the same name and makes the ones the resume lacks", () => {
    const content = { basics: { name: "Ada" }, skills: [{ name: "frontend", level: "Expert", keywords: ["React"] }] };
    const picked = [
      { group: "Frontend", names: ["react", "CSS"] },
      { group: "Backend", names: ["Go"] },
      { group: "Mobile", names: [] },
    ];
    expect(putSkills(content, picked, LIMITS)).toEqual({
      basics: { name: "Ada" },
      skills: [
        { name: "frontend", level: "Expert", keywords: ["React", "CSS"] },
        { name: "Backend", keywords: ["Go"] },
      ],
    });
  });

  it("adds no more than the api takes", () => {
    const names = ["1", "2", "3", "4"];
    const picked = ["A", "B", "C", "D"].map((group) => ({ group, names }));
    const { skills } = putSkills({}, picked, LIMITS);
    expect(skills?.map(({ name, keywords }) => [name, keywords?.length])).toEqual([["A", 3], ["B", 3], ["C", 3]]);
  });
});

describe("fillEntry", () => {
  const mobile = { group: "Mobile", names: ["React", "Expo"] };
  const none = { group: "Frontend", names: [] };
  it.each([
    ["takes the name of the only group", {}, [none, mobile], { name: "Mobile", keywords: ["React", "Expo"] }],
    ["keeps its own name", { name: "Apps" }, [mobile], { name: "Apps", keywords: ["React", "Expo"] }],
    [
      "stays without a name when there are several",
      {},
      [mobile, { group: "Backend", names: ["react", "Go"] }],
      { keywords: ["React", "Expo", "Go"] },
    ],
    ["stays without a name for skills without a group", {}, [{ group: "", names: ["Go"] }], { keywords: ["Go"] }],
  ])("%s", (_, entry, picked, expected) => {
    expect(fillEntry(entry, picked, 3)).toEqual(expected);
  });
});

describe("holdsSkill", () => {
  it.each([
    ["Node.js", { name: "NodeJS", key: "nodejs" }, true],
    ["React", { name: "ReactJS", key: "react" }, true],
    ["Java", { name: "JavaScript", key: "javascript" }, false],
  ])("compares %s with the skill %o", (name, skill, expected) => {
    expect(holdsSkill([name], skill)).toBe(expected);
  });
});
