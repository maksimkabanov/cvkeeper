import { describe, expect, it } from "vitest";
import type { JsonResume } from "../../profile-data/model/types";
import { adviceFor, GUIDE_SECTIONS, isStepDone } from "./steps";

const doneOf = (content: JsonResume) => GUIDE_SECTIONS.filter((step) => isStepDone(content, step));
const basics = { name: "Ada", label: "Analyst", email: "ada@example.com" };

describe("the guide through a first profile", () => {
  it.each<[string, JsonResume, string[]]>([
    ["what the sign-up has told", { basics: { name: "Ada", email: "ada@example.com" } }, []],
    ["the basics without a summary", { basics }, ["basics"]],
    ["blank entries, as opening a step adds them", { basics, work: [{ id: "w" }], skills: [{}] }, ["basics"]],
    ["projects of one's own in place of jobs", { projects: [{ name: "Engine" }] }, ["work"]],
    ["every step", { basics, work: [{ id: "w", name: "Acme" }], education: [{ area: "Maths" }], skills: [{ name: "Go" }] }, [...GUIDE_SECTIONS]],
  ])("knows the steps done with %s", (_name, content, done) => {
    expect(doneOf(content)).toEqual(done);
  });

  it("names what is still worth adding", () => {
    expect(adviceFor({ basics: { name: " ", phone: "1" }, skills: [{ name: "Go" }] })).toEqual([
      "name",
      "label",
      "summary",
      "work",
      "education",
    ]);
    expect(adviceFor({ basics: { ...basics, summary: "Counts." }, work: [{ name: "Acme" }], education: [{ area: "Maths" }], skills: [{ name: "Go" }] })).toEqual([]);
  });
});
