import { useCallback, useEffect, useMemo, useRef } from "react";
import { type InfiniteData, keepPreviousData, type QueryKey, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { putQueryData } from "../queries/query-changes";

/** A page of a paged list endpoint of the api. */
export type Page<T> = { items: T[]; nextCursor: string | null };

/** Loads the page after `cursor`, the first one without it. `signal` stops it when the list asks for something else. */
export type FetchPage<T> = (cursor: string | undefined, signal: AbortSignal) => Promise<Page<T>>;

/** The limit of pages for a list above another one: it takes little room until the user asks for more of it. */
export const firstFew = (cursor: string | undefined) => (cursor === undefined ? 4 : 20);

/**
 * Appends a page to the items already shown. A record changed while the user
 * scrolled may come again on a later page: the copy already shown stays.
 */
export function mergePage<T extends { id: string }>(items: T[], page: T[]): T[] {
  const seen = new Set(items.map((item) => item.id));
  return [...items, ...page.filter((item) => !seen.has(item.id))];
}

const itemsOf = <T extends { id: string }>(data: InfiniteData<Page<T>> | undefined) =>
  data?.pages.reduce<T[]>((items, page) => mergePage(items, page.items), []);

/**
 * A list read page by page from the api, for infinite scroll: the first page
 * loads at once and again whenever `queryKey` changes, the next ones on
 * `loadMore`. The key names all that `fetchPage` depends on; without
 * `fetchPage` nothing is asked for. With `keepsShown` the items of the last key
 * stay until those of the new one come. A list is empty only at its end: when
 * all that was loaded is gone, the next page is asked for and there are no
 * items until it comes.
 */
export function useInfiniteList<T extends { id: string }>(
  queryKey: QueryKey,
  fetchPage: FetchPage<T> | undefined,
  { keepsShown = false } = {},
) {
  const client = useQueryClient();
  const { data, hasNextPage, isFetching, isError, isRefetchError, fetchNextPage, refetch } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => fetchPage!(pageParam, signal),
    enabled: fetchPage !== undefined,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // Another visit starts with the first page: all of the pages would be loaded again, and what is shown would jump
    gcTime: 0,
    ...(keepsShown && { placeholderData: keepPreviousData<InfiniteData<Page<T>, string | undefined>> }),
  });
  const loaded = useMemo(() => itemsOf(data), [data]);
  const emptied = loaded?.length === 0 && hasNextPage;
  const items = emptied ? undefined : loaded;

  const latest = useRef(queryKey);
  useEffect(() => {
    latest.current = queryKey;
  });

  const loadMore = useCallback(() => {
    if (isFetching) return;
    // What is shown could not be brought up to date: trying again is about that, also with no page to come
    if (isRefetchError) void refetch();
    else if (hasNextPage) void fetchNextPage();
  }, [hasNextPage, isFetching, isRefetchError, fetchNextPage, refetch]);

  useEffect(() => {
    if (emptied && !isError) loadMore();
  }, [emptied, isError, loadMore]);

  /** Loads the first page again, dropping what was shown. */
  const reload = useCallback(() => {
    void client.resetQueries({ queryKey: latest.current, exact: true });
  }, [client]);

  /** Changes the shown items in place, after a change the user made. */
  const update = useCallback(
    (changeItems: (items: T[]) => T[]) =>
      putQueryData<InfiniteData<Page<T>>>(client, latest.current, (known) => {
        const items = itemsOf(known);
        // One page of all that is shown, with the way to the next one
        return items && { pages: [{ items: changeItems(items), nextCursor: known?.pages.at(-1)?.nextCursor ?? null }], pageParams: [undefined] };
      }),
    [client],
  );

  return { items, hasMore: hasNextPage, loading: isFetching, failed: isError && !isFetching, loadMore, reload, update };
}
