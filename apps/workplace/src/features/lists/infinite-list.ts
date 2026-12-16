import { useCallback, useEffect, useRef, useState } from "react";

/** A page of a paged list endpoint of the api. */
export type Page<T> = { items: T[]; nextCursor: string | null };

/** Loads the page after `cursor`, the first one without it. */
export type FetchPage<T> = (cursor: string | undefined) => Promise<Page<T>>;

/**
 * Appends a page to the items already shown. A record changed while the user
 * scrolled may come again on a later page: the copy already shown stays.
 */
export function mergePage<T extends { id: string }>(items: T[], page: T[]): T[] {
  const seen = new Set(items.map((item) => item.id));
  return [...items, ...page.filter((item) => !seen.has(item.id))];
}

/** Every item of a paged endpoint at once, for when a part of them is no use. */
export async function allPages<T extends { id: string }>(fetchPage: FetchPage<T>): Promise<T[]> {
  let items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await fetchPage(cursor);
    items = mergePage(items, page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return items;
}

type State<T> = {
  /** Undefined until the first page arrives. */
  items: T[] | undefined;
  cursor: string | null;
  loading: boolean;
  failed: boolean;
};

const initial = { items: undefined, cursor: null, loading: false, failed: false };

/**
 * A list read page by page from the api, for infinite scroll: the first page
 * loads at once and again whenever `fetchPage` changes (memoize it), the next
 * ones on `loadMore`.
 */
export function useInfiniteList<T extends { id: string }>(fetchPage: FetchPage<T> | undefined) {
  const [state, setState] = useState<State<T>>(initial);
  // Answers to a list that was reset since they were asked are dropped.
  const generation = useRef(0);
  const busy = useRef(false);

  const load = useCallback(
    async (cursor: string | undefined) => {
      if (!fetchPage) return;
      const reset = cursor === undefined;
      if (busy.current && !reset) return;
      const asked = reset ? ++generation.current : generation.current;
      busy.current = true;
      setState((current) => ({
        ...(reset ? initial : current),
        loading: true,
        failed: false,
      }));
      try {
        const page = await fetchPage(cursor);
        if (asked !== generation.current) return;
        setState((current) => ({
          items: mergePage(reset ? [] : (current.items ?? []), page.items),
          cursor: page.nextCursor,
          loading: false,
          failed: false,
        }));
      } catch {
        if (asked !== generation.current) return;
        setState((current) => ({ ...current, loading: false, failed: true }));
      } finally {
        if (asked === generation.current) busy.current = false;
      }
    },
    [fetchPage],
  );

  useEffect(() => {
    void load(undefined);
  }, [load]);

  const { cursor, loading, failed } = state;
  const loadMore = useCallback(() => {
    if (cursor !== null && !loading) void load(cursor);
  }, [cursor, loading, load]);

  /** Loads the first page again, dropping what was shown. */
  const reload = useCallback(() => void load(undefined), [load]);

  /** Changes the shown items in place, after a change the user made. */
  const update = useCallback((change: (items: T[]) => T[]) => {
    setState((current) => (current.items ? { ...current, items: change(current.items) } : current));
  }, []);

  return {
    items: state.items,
    hasMore: cursor !== null,
    loading,
    failed,
    loadMore,
    reload,
    update,
  };
}
