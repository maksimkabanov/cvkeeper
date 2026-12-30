import { ApiError, ExperienceService, ProfileDataService, ProfileDraftsService, SkillsService, VacanciesService } from "@repo/api-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { collectMyData } from "./my-data";

const me = { name: "Ann", email: "ann@example.com" };

const refusal = (status: number) =>
  new ApiError({ method: "GET", url: "" }, { url: "", ok: false, status, statusText: "", body: {} }, "");

/** An api with these pages of profiles; `failures` are the answers for some of them. */
function serve(pages: string[][], failures: Record<string, number> = {}) {
  vi.spyOn(SkillsService, "skillsControllerFind").mockRejectedValue(refusal(failures.skills ?? 403));
  vi.spyOn(ExperienceService, "experienceControllerFind").mockResolvedValue({ content: {}, updatedAt: null });
  vi.spyOn(ProfileDraftsService, "profileDraftsControllerList").mockRejectedValue(refusal(failures.offered ?? 404));
  vi.spyOn(VacanciesService, "vacanciesControllerPage").mockResolvedValue({ items: [], nextCursor: null });
  vi.spyOn(ProfileDataService, "profileDataControllerFindPage").mockImplementation(((_: unknown, cursor?: string) => {
    const index = Number(cursor ?? 0);
    const nextCursor = index + 1 < pages.length ? String(index + 1) : null;
    return Promise.resolve({ items: pages[index].map((id) => ({ id })), nextCursor });
  }) as never);
  vi.spyOn(ProfileDataService, "profileDataControllerFindOne").mockImplementation(((id: string) =>
    failures[id]
      ? Promise.reject(refusal(failures[id]))
      : Promise.resolve({ id, title: id, project: "", content: { basics: { name: id } } })) as never);
}

describe("collectMyData", () => {
  afterEach(() => vi.restoreAllMocks());

  it("holds the profiles of every page once, with their resumes", async () => {
    serve([["a", "b"], ["b", "c"]]);
    const data = await collectMyData(me);
    expect(data.account).toEqual(me);
    expect(data.profiles.map(({ title, resume }) => [title, resume.basics?.name])).toEqual([
      ["a", "a"],
      ["b", "b"],
      ["c", "c"],
    ]);
  });

  it("goes on without a profile deleted meanwhile", async () => {
    serve([["a", "b"]], { a: 404 });
    expect((await collectMyData(me)).profiles.map(({ title }) => title)).toEqual(["b"]);
  });

  it("holds the profiles offered to the company", async () => {
    serve([["a"]]);
    vi.spyOn(ProfileDraftsService, "profileDraftsControllerList").mockResolvedValue({
      items: [{ id: "x" }, { id: "accepted" }],
    } as never);
    vi.spyOn(ProfileDraftsService, "profileDraftsControllerFind").mockImplementation(((id: string) =>
      id === "x"
        ? Promise.resolve({ id, title: "Offered", project: "", content: { basics: { name: "Ann" } } })
        : Promise.reject(refusal(404))) as never);
    const { offeredProfiles } = await collectMyData(me);
    expect(offeredProfiles?.map(({ title, resume }) => [title, resume.basics?.name])).toEqual([["Offered", "Ann"]]);
  });

  it("holds the skills with their levels and groups", async () => {
    serve([["a"]]);
    vi.spyOn(SkillsService, "skillsControllerFind").mockResolvedValue({
      skills: [{ id: "1", key: "react", spellings: ["react", "reactjs"], name: "React", level: 5 }],
      groups: [
        { id: "2", name: "Web", skillIds: ["1"] },
        { id: "3", name: "Other", skillIds: [] },
      ],
    });
    expect((await collectMyData(me)).skills).toEqual([{ name: "React", level: 5, groups: ["Web"] }]);
  });

  it("holds the history of the person, when there is one", async () => {
    serve([["a"]]);
    expect(await collectMyData(me)).not.toHaveProperty("experience");
    const content = { work: [{ id: "acme", name: "Acme" }] };
    vi.spyOn(ExperienceService, "experienceControllerFind").mockResolvedValue({ content, updatedAt: "2026-12-30T10:00:00.000Z" });
    expect((await collectMyData(me)).experience).toEqual(content);
  });

  it("fails when the skills did not load", async () => {
    serve([["a"]], { skills: 500 });
    await expect(collectMyData(me)).rejects.toThrow();
  });

  it("holds the vacancies with their texts", async () => {
    serve([["a"]]);
    vi.spyOn(VacanciesService, "vacanciesControllerPage").mockResolvedValue({
      items: [{ id: "v" }, { id: "deleted" }],
      nextCursor: null,
    } as never);
    vi.spyOn(VacanciesService, "vacanciesControllerOne").mockImplementation(((id: string) =>
      id === "v"
        ? Promise.resolve({ id, title: "Developer", company: "Acme", text: "The whole text" })
        : Promise.reject(refusal(404))) as never);
    expect((await collectMyData(me)).vacancies).toMatchObject([{ title: "Developer", text: "The whole text" }]);
  });

  it("fails when the offered profiles did not load", async () => {
    serve([["a"]], { offered: 500 });
    await expect(collectMyData(me)).rejects.toThrow();
  });

  it("fails rather than leaves out a profile that did not load", async () => {
    serve([["a", "b"]], { b: 500 });
    await expect(collectMyData(me)).rejects.toThrow();
  });
});
