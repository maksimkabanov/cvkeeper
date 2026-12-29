import { describe, expect, it } from "vitest";
import { levelsIn } from "./skill-levels";

const skill = (name: string, level: number | null, spellings = [name.toLowerCase()]) => ({
  id: name,
  key: spellings[0] ?? "",
  spellings,
  name,
  level,
});

describe("levelsIn", () => {
  const skills = [skill("React", 5, ["react", "reactjs"]), skill("Docker", 3), skill("CSS", null), skill("Go", 4)];

  it("has the levels of the skills this resume names, in any spelling, and of no others", () => {
    const data = { skills: [{ name: "Frontend", keywords: ["React.js", "CSS"] }, { name: "docker" }] };
    expect(levelsIn(data, { skills })).toEqual([
      { names: ["react", "reactjs"], level: 5 },
      { names: ["docker"], level: 3 },
    ]);
  });

  it.each([{}, { skills: "React" }, { skills: [null, { keywords: "React" }, { keywords: ["CSS"] }] }])(
    "is empty for %j",
    (data) => {
      expect(levelsIn(data, { skills })).toBeUndefined();
    },
  );
});
