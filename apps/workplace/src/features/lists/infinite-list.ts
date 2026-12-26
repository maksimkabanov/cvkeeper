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

/** The items of `loadUntil`, or why there are none: a page failed, or the list was loaded anew meanwhile. */
export type LoadedUntil<T> = T[] | "failed" | "reset";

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
  /** The same state, for who asks for several pages in a row. */
  const latest = useRef<State<T>>(initial);
  // Answers to a list that was reset since they were asked are dropped.
  const generation = useRef(0);
  /** The page that is being loaded. */
  const running = useRef<Promise<boolean>>(undefined);

  const change = useCallback((next: Partial<State<T>>) => {
    latest.current = { ...latest.current, ...next };
    setState(latest.current);
  }, []);

  /** Resolves to whether the page has come. */
  const load = useCallback(
    (cursor: string | undefined): Promise<boolean> => {
      if (!fetchPage) return Promise.resolve(false);
      const reset = cursor === undefined;
      if (running.current && !reset) return running.current;
      const asked = reset ? ++generation.current : generation.current;
      change({ ...(reset && initial), loading: true, failed: false });
      const run = async () => {
        try {
          const page = await fetchPage(cursor);
          if (asked !== generation.current) return false;
          running.current = undefined;
          change({
            items: mergePage(reset ? [] : (latest.current.items ?? []), page.items),
            cursor: page.nextCursor,
            loading: false,
          });
          return true;
        } catch {
          if (asked !== generation.current) return false;
          running.current = undefined;
          change({ loading: false, failed: true });
          return false;
        }
      };
      const started = run();
      running.current = started;
      return started;
    },
    [fetchPage, change],
  );

  useEffect(() => {
    void load(undefined);
  }, [load]);

  const loadMore = useCallback(() => {
    const { cursor, loading } = latest.current;
    if (cursor !== null && !loading) void load(cursor);
  }, [load]);

  /**
   * Loads pages one after another until the items are enough or the list ends.
   */
  const loadUntil = useCallback(
    async (enough: (items: T[]) => boolean): Promise<LoadedUntil<T>> => {
      const asked = generation.current;
      await running.current;
      for (;;) {
        const { items, cursor } = latest.current;
        if (asked !== generation.current) return "reset";
        if (!items) return "failed";
        if (cursor === null || enough(items)) return items;
        if (!(await load(cursor)) && asked === generation.current) return "failed";
      }
    },
    [load],
  );

  /** Loads the first page again, dropping what was shown. */
  const reload = useCallback(() => void load(undefined), [load]);

  /** Changes the shown items in place, after a change the user made. */
  const update = useCallback(
    (changeItems: (items: T[]) => T[]) => {
      const { items } = latest.current;
      if (items) change({ items: changeItems(items) });
    },
    [change],
  );

  const { items, cursor, loading, failed } = state;
  return { items, hasMore: cursor !== null, loading, failed, loadMore, loadUntil, reload, update };
}
