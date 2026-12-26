import { ApiError, ProfileDataService } from "@repo/api-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { collectMyData } from "./my-data";

const me = { name: "Ann", email: "ann@example.com" };

const refusal = (status: number) =>
  new ApiError({ method: "GET", url: "" }, { url: "", ok: false, status, statusText: "", body: {} }, "");

/** An api with these pages of profiles; `failures` are the answers for some of them. */
function serve(pages: string[][], failures: Record<string, number> = {}) {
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

  it("fails rather than leaves out a profile that did not load", async () => {
    serve([["a", "b"]], { b: 500 });
    await expect(collectMyData(me)).rejects.toThrow();
  });
});
