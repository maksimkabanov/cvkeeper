import { MutationObserver, type QueryClient, QueryObserver } from "@tanstack/react-query";
import { ApiError, SkillsService } from "@repo/api-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "../queries/query-client";
import type { SkillList } from "./model";
import { latestLevels } from "./skill-levels";
import { skillsChange, skillsQuery } from "./skills-query";

const listOf = (...names: string[]): SkillList => ({
  groups: [],
  skills: names.map((name) => ({ id: name, key: name.toLowerCase(), spellings: [name.toLowerCase()], name, level: 3 })),
});

type Answer = Awaited<ReturnType<typeof SkillsService.skillsControllerFind>>;

/** A request that is answered by hand. */
function request() {
  let answer!: (list: Answer) => void;
  let refuse!: (error: unknown) => void;
  const promise = new Promise<Answer>((resolve, reject) => {
    answer = resolve;
    refuse = reject;
  });
  return { promise, answer, refuse };
}

const refusal = (status: number) =>
  new ApiError(
    { method: "GET", url: "/api/skills" },
    { url: "/api/skills", ok: false, status, statusText: "", body: {} },
    "refused",
  );

describe("the list of skills", () => {
  let client: QueryClient;
  let leave: () => void;
  const find = vi.spyOn(SkillsService, "skillsControllerFind");
  const reads = (promise: Promise<Answer>) =>
    find.mockReturnValueOnce(promise as ReturnType<typeof SkillsService.skillsControllerFind>);
  const open = () => {
    const page = new QueryObserver(client, skillsQuery);
    leave = page.subscribe(() => undefined);
    return page;
  };
  const change = (promise: () => Promise<SkillList>) =>
    new MutationObserver(client, skillsChange(client)).mutate(promise);

  beforeEach(() => {
    vi.useFakeTimers();
    find.mockReset();
    leave = () => undefined;
    client = createQueryClient();
  });
  afterEach(() => {
    leave();
    client.clear();
    vi.useRealTimers();
  });

  it("keeps a change when the list asked for before it comes later", async () => {
    const read = request();
    reads(read.promise);
    const page = open();
    await change(async () => listOf("React", "Go"));
    read.answer(listOf("React"));
    await vi.runAllTimersAsync();
    expect(page.getCurrentResult().data).toEqual(listOf("React", "Go"));
  });

  it("ends with the last of several quick changes, also after a refused one", async () => {
    reads(Promise.resolve(listOf()));
    const page = open();
    const slow = request();
    const refused = change(() => slow.promise);
    const last = change(async () => listOf("Go"));
    slow.refuse(refusal(409));
    await expect(refused).rejects.toMatchObject({ status: 409 });
    await last;
    expect(page.getCurrentResult().data).toEqual(listOf("Go"));
  });

  it.each([
    [403, 1],
    [404, 1],
    [503, 2],
  ])("after an answer of %i asks %i time(s) in all and fails", async (status, times) => {
    find.mockImplementation(() => Promise.reject(refusal(status)) as ReturnType<typeof SkillsService.skillsControllerFind>);
    const page = open();
    await vi.runAllTimersAsync();
    expect(find).toHaveBeenCalledTimes(times);
    expect(page.getCurrentResult().isError).toBe(true);
  });

  const print = { settings: { skillLevelStyle: "dots" } as never, data: { skills: [{ name: "Go" }] } };

  it("prints the levels as they are now, not as they were read before", async () => {
    client.setQueryData(skillsQuery.queryKey, listOf("React"));
    reads(Promise.resolve(listOf("Go")));
    expect(await latestLevels(client, print)).toEqual([{ names: ["go"], level: 3 }]);
  });

  it("prints without levels in an account that has no list, and not at all when they cannot be read", async () => {
    reads(Promise.reject(refusal(403)));
    expect(await latestLevels(client, print)).toBeUndefined();
    find.mockImplementation(() => Promise.reject(refusal(500)) as ReturnType<typeof SkillsService.skillsControllerFind>);
    const failing = expect(latestLevels(client, print)).rejects.toMatchObject({ status: 500 });
    await vi.runAllTimersAsync();
    await failing;
  });
});
