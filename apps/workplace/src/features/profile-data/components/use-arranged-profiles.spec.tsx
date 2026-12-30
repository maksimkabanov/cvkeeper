// @vitest-environment happy-dom
import { ProfileDataService } from "@repo/api-client";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryProvider } from "../../queries/query-provider";
import type { ProfileDataSummary } from "../model/types";
import { useArrangedProfiles } from "./use-arranged-profiles";

const PAGE = 2;
const stored = ["d", "b", "c", "a"].map(
  (title, index) =>
    ({ id: title, title, createdAt: `2026-12-0${9 - index}`, updatedAt: `2026-12-0${9 - index}` }) as ProfileDataSummary,
);
const find = vi.spyOn(ProfileDataService, "profileDataControllerFindPage");

beforeEach(() => {
  localStorage.clear();
  // The cursor is the number of those before the page
  find.mockReset().mockImplementation((async (_limit?: number, cursor = "0", q = "", sort?: string) => {
    const found = stored.filter(({ title }) => title.includes(q));
    if (sort === "title_asc") found.sort((a, b) => a.title.localeCompare(b.title));
    const end = Number(cursor) + PAGE;
    return { items: found.slice(Number(cursor), end), nextCursor: end < found.length ? String(end) : null };
  }) as never);
});
afterEach(cleanup);

const open = (search: string) =>
  renderHook(({ search }) => useArrangedProfiles({ search }), { initialProps: { search }, wrapper: QueryProvider });
type Shown = ReturnType<typeof open>["result"];
const titles = (result: Shown) => result.current.list.items?.map(({ title }) => title);

it("asks the api for the order chosen while a search had found all of its few", async () => {
  const { result, rerender } = open("b");
  await waitFor(() => expect(titles(result)).toEqual(["b"]));
  act(() => result.current.arrange({ sort: "title_asc" }));
  rerender({ search: "" });
  await waitFor(() => expect(titles(result)).toEqual(["a", "b"]));
});

it("arranges a list loaded to its end without the api", async () => {
  const { result } = open("b");
  await waitFor(() => expect(titles(result)).toEqual(["b"]));
  act(() => result.current.arrange({ sort: "title_asc" }));
  await waitFor(() => expect(result.current.arrangement.sort).toBe("title_asc"));
  expect(find).toHaveBeenCalledTimes(1);
});
