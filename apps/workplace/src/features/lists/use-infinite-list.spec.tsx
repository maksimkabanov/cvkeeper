// @vitest-environment happy-dom
import { useQueryClient } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QueryProvider } from "../queries/query-provider";
import { type FetchPage, type Page, useInfiniteList } from "./infinite-list";

type Item = { id: string; title?: string };

/** The pages a, b and c of a list; a page can be held back or fail. */
const pages: Record<string, Page<Item>> = {
  first: { items: [{ id: "a" }], nextCursor: "b" },
  b: { items: [{ id: "b" }], nextCursor: "c" },
  c: { items: [{ id: "c" }], nextCursor: null },
};
const answer: FetchPage<Item> = async (cursor) => pages[cursor ?? "first"] as Page<Item>;

const open = (fetchPage: FetchPage<Item>) =>
  renderHook(({ search }) => useInfiniteList<Item>(["test", search], fetchPage), {
    initialProps: { search: "" },
    wrapper: QueryProvider,
  });
const ids = (items: Item[] | undefined) => items?.map(({ id }) => id);

afterEach(cleanup);

it("adds the next pages up to the end", async () => {
  const { result } = open(answer);
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a"]));
  act(() => result.current.loadMore());
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a", "b"]));
  act(() => result.current.loadMore());
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a", "b", "c"]));
  expect(result.current.hasMore).toBe(false);
});

it("keeps what is shown when a later page fails, and loads it on another try", async () => {
  const fetchPage = vi.fn(answer);
  const { result } = open(fetchPage);
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  fetchPage.mockRejectedValueOnce(new Error("away")).mockRejectedValueOnce(new Error("away"));
  act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.failed).toBe(true), { timeout: 3_000 });
  expect(ids(result.current.items)).toEqual(["a"]);
  act(() => result.current.loadMore());
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a", "b"]));
});

it("tries again to bring a list with no page to come up to date", async () => {
  const fetchPage = vi.fn<FetchPage<Item>>().mockResolvedValue(pages.c as Page<Item>);
  const { result } = renderHook(() => ({ list: useInfiniteList<Item>(["whole"], fetchPage), client: useQueryClient() }), {
    wrapper: QueryProvider,
  });
  await waitFor(() => expect(ids(result.current.list.items)).toEqual(["c"]));
  fetchPage.mockRejectedValueOnce(new Error("away")).mockRejectedValueOnce(new Error("away"));
  void act(() => void result.current.client.invalidateQueries());
  await waitFor(() => expect(result.current.list.failed).toBe(true), { timeout: 3_000 });
  fetchPage.mockResolvedValue({ items: [], nextCursor: null });
  act(() => result.current.list.loadMore());
  await waitFor(() => expect(result.current.list.items).toEqual([]));
});

it("keeps a change made while the next page is on its way, and still gets that page", async () => {
  let late!: (page: Page<Item>) => void;
  const fetchPage = vi.fn(answer);
  const { result } = open(fetchPage);
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  fetchPage.mockReturnValueOnce(new Promise((resolve) => (late = resolve)));
  act(() => result.current.loadMore());
  await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
  act(() => result.current.update((items) => items.map((item) => ({ ...item, title: "new" }))));
  await act(async () => late(pages.b as Page<Item>));
  await waitFor(() => expect(result.current.loading).toBe(false));
  act(() => result.current.loadMore());
  await waitFor(() => expect(result.current.items).toEqual([{ id: "a", title: "new" }, { id: "b" }]));
});

it("goes on to the next page when all that was loaded is gone, and is not empty meanwhile", async () => {
  const { result } = open(answer);
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a"]));
  act(() => result.current.update(() => []));
  await waitFor(() => expect(ids(result.current.items)).not.toEqual(["a"]));
  expect(result.current.items).not.toEqual([]);
  await waitFor(() => expect(ids(result.current.items)).toEqual(["b"]));
});

it("starts again with the first page alone", async () => {
  const { result } = open(answer);
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  act(() => result.current.loadMore());
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a", "b"]));
  act(() => result.current.reload());
  await waitFor(() => expect(ids(result.current.items)).toEqual(["a"]));
});

it("shows nothing of the old search while a new one loads", async () => {
  const fetchPage = vi.fn(answer);
  const { result, rerender } = open(fetchPage);
  await waitFor(() => expect(result.current.items).toBeDefined());
  fetchPage.mockReturnValue(new Promise(() => {}));
  rerender({ search: "x" });
  expect(result.current.items).toBeUndefined();
  expect(result.current.loading).toBe(true);
});

it("loads pages until there are enough, also from before the first one", async () => {
  const fetchPage = vi.fn(answer);
  const { result } = open(fetchPage);
  const loaded = await act(() => result.current.loadUntil((items) => items.length >= 2));
  expect(ids(loaded as Item[])).toEqual(["a", "b"]);
  expect(fetchPage).toHaveBeenCalledTimes(2);
});

it.each([
  ["another search", "x", "reset"],
  ["a failed page", "", "failed"],
])("tells that loading ended with %s", async (_, search, outcome) => {
  const fetchPage = vi.fn(answer);
  const { result, rerender } = open(fetchPage);
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  let end!: () => void;
  fetchPage.mockImplementation(
    () =>
      new Promise((resolve, reject) => {
        end = () => (search ? resolve(pages.b as Page<Item>) : reject(new Error("away")));
      }),
  );
  let loading!: Promise<unknown>;
  act(() => void (loading = result.current.loadUntil(() => false)));
  await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
  const endFirst = end;
  if (search) rerender({ search });
  fetchPage.mockRejectedValue(new Error("away"));
  await act(async () => endFirst());
  expect(await act(() => loading)).toBe(outcome);
});
