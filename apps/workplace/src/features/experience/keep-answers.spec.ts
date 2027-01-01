import { ApiError, ExperienceService } from "@repo/api-client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { JsonResume } from "../profile-data/model/types";
import { type Answers, placesOf } from "../tailoring/model/answers";
import { keepAnswers } from "./keep-answers";

const find = vi.spyOn(ExperienceService, "experienceControllerFind");
const save = vi.spyOn(ExperienceService, "experienceControllerSave");
beforeEach(() => {
  find.mockReset();
  save.mockReset().mockResolvedValue({} as never);
});

const RESUME: JsonResume = {
  work: [{ id: "a", name: "Acme", startDate: "2023-01", highlights: ["Worded for a vacancy"] }],
  projects: [{ name: "Queue", workId: "a", description: "Jobs" }],
  skills: [{ name: "Tools", keywords: ["Git"] }],
};
const answer = (section: string, text: string, added = true) => ({
  place: placesOf(RESUME).find((place) => place.section === section)!.key,
  text,
  added,
});
const stored = (content: JsonResume, updatedAt: string | null = "v1") => ({ content, updatedAt }) as never;
const HISTORY: JsonResume = { work: [{ id: "x", name: "Acme", startDate: "2023-01", highlights: ["As it was"] }] };
const saved = () => save.mock.calls.at(-1)?.[0].content as JsonResume;
const conflict = () => new ApiError({ method: "PUT", url: "" }, { url: "", ok: false, status: 409, statusText: "", body: {} }, "");

describe("keepAnswers", () => {
  it("adds only the new point to the same job, over the version it has read", async () => {
    find.mockResolvedValue(stored(HISTORY));
    expect(await keepAnswers(RESUME, { r1: answer("work", "Ran Kubernetes") })).toBe("kept");
    expect(save.mock.calls[0][0].updatedAt).toBe("v1");
    expect(saved().work).toEqual([{ ...HISTORY.work![0], highlights: ["As it was", "Ran Kubernetes"] }]);
    expect(saved().projects).toBeUndefined();
  });

  it("brings a project the history lacks, with its job there", async () => {
    find.mockResolvedValue(stored(HISTORY));
    await keepAnswers(RESUME, { r1: answer("projects", "Handles a million jobs") });
    expect(saved().projects).toMatchObject([{ name: "Queue", workId: "x", highlights: ["Handles a million jobs"] }]);
    expect(saved().work).toEqual(HISTORY.work);
  });

  it("adds to what was saved meanwhile instead of writing over it", async () => {
    const newer: JsonResume = { work: [{ ...HISTORY.work![0], highlights: ["As it was", "Typed in another tab"] }] };
    find.mockResolvedValueOnce(stored(HISTORY)).mockResolvedValueOnce(stored(newer, "v2"));
    save.mockRejectedValueOnce(conflict());
    expect(await keepAnswers(RESUME, { r1: answer("work", "Ran Kubernetes") })).toBe("kept");
    expect(save.mock.calls[1][0].updatedAt).toBe("v2");
    expect(saved().work?.[0].highlights).toEqual(["As it was", "Typed in another tab", "Ran Kubernetes"]);
  });

  it.each<[string, JsonResume, string | null, Answers]>([
    ["a history that was never begun", {}, null, { r1: answer("work", "Ran Kubernetes") }],
    ["a point that is there", { work: [{ ...HISTORY.work![0], highlights: ["ran kubernetes."] }] }, "v1", { r1: answer("work", "Ran Kubernetes") }],
    ["a skill, which has a list of its own", HISTORY, "v1", { r1: answer("skills", "Kubernetes") }],
    ["an answer that was not added", HISTORY, "v1", { r1: answer("work", "Ran Kub", false) }],
  ])("saves nothing for %s", async (_name, content, updatedAt, answers) => {
    find.mockResolvedValue(stored(content, updatedAt));
    expect(await keepAnswers(RESUME, answers)).toBe("nothing");
    expect(save).not.toHaveBeenCalled();
  });

  it("tells when it could not be done", async () => {
    find.mockResolvedValue(stored(HISTORY));
    save.mockRejectedValue(conflict());
    expect(await keepAnswers(RESUME, { r1: answer("work", "Ran Kubernetes") })).toBe("failed");
  });
});
