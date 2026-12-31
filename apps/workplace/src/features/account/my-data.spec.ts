import { ApiError, EmployeeSkillsService, ExperienceService, MyDataService, SkillsService } from "@repo/api-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { collectMyData } from "./my-data";

const me = { name: "Ann", email: "ann@example.com" };

const refusal = (status: number) =>
  new ApiError({ method: "GET", url: "" }, { url: "", ok: false, status, statusText: "", body: {} }, "");

const profile = (name: string) => ({ title: name, project: "", content: { basics: { name } } });
/** Answers with these pages one after another. */
const inPages = (pages: object[][]) => (cursor?: string) => {
  const index = Number(cursor ?? 0);
  return Promise.resolve({ items: pages[index], nextCursor: index + 1 < pages.length ? String(index + 1) : null });
};

const profiles = vi.spyOn(MyDataService, "myDataControllerProfiles");
const offered = vi.spyOn(MyDataService, "myDataControllerOfferedProfiles");
const vacancies = vi.spyOn(MyDataService, "myDataControllerVacancies");
const skills = vi.spyOn(SkillsService, "skillsControllerFind");
const employeeSkills = vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerFindOwn");
const experience = vi.spyOn(ExperienceService, "experienceControllerFind");

/** To the end, however long it waits between tries. */
const collect = async () => {
  const data = collectMyData(me);
  data.catch(() => {});
  await vi.runAllTimersAsync();
  return data;
};

describe("collectMyData", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    profiles.mockReset().mockImplementation(inPages([[profile("a"), profile("b")], [profile("c")]]) as never);
    offered.mockReset().mockImplementation(inPages([[]]) as never);
    vacancies.mockReset().mockImplementation(inPages([[]]) as never);
    skills.mockReset().mockRejectedValue(refusal(403));
    employeeSkills.mockReset().mockRejectedValue(refusal(403));
    experience.mockReset().mockResolvedValue({ content: {}, updatedAt: null });
  });
  afterEach(() => vi.useRealTimers());

  it("holds the profiles of every page, with their resumes", async () => {
    const data = await collect();
    expect(data.account).toEqual(me);
    expect(data.profiles.map(({ title, resume }) => [title, resume.basics?.name])).toEqual([
      ["a", "a"],
      ["b", "b"],
      ["c", "c"],
    ]);
    for (const part of ["offeredProfiles", "vacancies", "skills", "experience"]) expect(data).not.toHaveProperty(part);
  });

  it("holds the offered profiles and the vacancies with their texts", async () => {
    offered.mockImplementation(inPages([[{ ...profile("x"), comment: "No" }]]) as never);
    vacancies.mockImplementation(inPages([[{ title: "Developer", company: "Acme", text: "The whole text" }]]) as never);
    const data = await collect();
    expect(data.offeredProfiles).toMatchObject([{ title: "x", comment: "No", resume: { basics: { name: "x" } } }]);
    expect(data.vacancies).toMatchObject([{ title: "Developer", text: "The whole text" }]);
  });

  it("holds the skills with their levels and groups", async () => {
    skills.mockResolvedValue({
      skills: [{ id: "1", key: "react", spellings: ["react", "reactjs"], name: "React", level: 5 }],
      groups: [
        { id: "2", name: "Web", skillIds: ["1"] },
        { id: "3", name: "Other", skillIds: [] },
      ],
    });
    expect((await collect()).skills).toEqual([{ name: "React", level: 5, groups: ["Web"] }]);
  });

  it("holds the levels of an employee, also those that wait for a manager", async () => {
    employeeSkills.mockResolvedValue({
      skills: [
        { key: "react", name: "React", level: 3, proposedLevel: 4 },
        { key: "go", name: "Go", level: null, proposedLevel: null },
      ],
    });
    expect((await collect()).employeeSkills).toEqual([{ name: "React", level: 3, proposedLevel: 4 }]);
  });

  it("holds the history of the person, when there is one", async () => {
    const content = { work: [{ id: "acme", name: "Acme" }] };
    experience.mockResolvedValue({ content, updatedAt: "2026-12-30T10:00:00.000Z" });
    expect((await collect()).experience).toEqual(content);
  });

  it("goes on after a page that failed for a while", async () => {
    profiles.mockRejectedValueOnce(new TypeError("away")).mockRejectedValueOnce(refusal(503));
    expect((await collect()).profiles).toHaveLength(3);
  });

  it.each([
    { name: "profiles", part: profiles },
    { name: "offered profiles", part: offered },
    { name: "vacancies", part: vacancies },
    { name: "skills", part: skills },
    { name: "skills of an employee", part: employeeSkills },
  ])("fails rather than leaves out the $name that did not load", async ({ part }) => {
    part.mockRejectedValue(refusal(500));
    await expect(collect()).rejects.toThrow();
  });
});
