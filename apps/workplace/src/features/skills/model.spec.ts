import { describe, expect, it } from "vitest";
import { arrangeSkills } from "./model";

const skill = (id: string) => ({ id, key: id, spellings: [id], name: id, level: null });

describe("arrangeSkills", () => {
  it("shows a skill in each of its groups, in their order, and the rest apart", () => {
    const [react, css, docker] = [skill("react"), skill("css"), skill("docker")];
    const web = { id: "1", name: "Web", skillIds: ["css", "react"] };
    const mobile = { id: "2", name: "Mobile", skillIds: ["react"] };
    const empty = { id: "3", name: "New", skillIds: [] };

    expect(arrangeSkills({ skills: [react, css, docker], groups: [web, mobile, empty] })).toEqual({
      groups: [
        { group: web, skills: [css, react] },
        { group: mobile, skills: [react] },
        { group: empty, skills: [] },
      ],
      ungrouped: [docker],
    });
  });
});
