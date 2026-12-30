import type { FetchQueryOptions, QueryClient, QueryKey } from "@tanstack/react-query";

/** Puts a change made here into what is shown. An answer still on its way may be from before it, so it is dropped. */
export function putQueryData<T>(client: QueryClient, queryKey: QueryKey, change: T | ((known: T | undefined) => T | undefined)) {
  // What was shown before the request is back at once, before the change is made to it
  void client.cancelQueries({ queryKey, exact: true });
  client.setQueryData<T>(queryKey, change);
  // Nothing was known to change yet: the dropped answer has to come again
  if (client.getQueryData(queryKey) === undefined) void client.invalidateQueries({ queryKey, exact: true });
}

/**
 * Asks now, also when an answer is on its way: it may be from before a change. Rejects when there is no answer. Whoever
 * waits for the dropped answer gets what was known before, or an error: where several ask together, use `fetchQuery`.
 */
export async function fetchAnew<T, E, D, K extends QueryKey>(client: QueryClient, options: FetchQueryOptions<T, E, D, K>): Promise<D> {
  await client.cancelQueries({ queryKey: options.queryKey, exact: true });
  return client.fetchQuery({ ...options, staleTime: 0 });
}

/** Options of a query that asks every `everyMs` while the tab is in sight, and at once when it comes back into sight. */
export const whileVisible = (everyMs: number) => ({ refetchInterval: everyMs, refetchOnWindowFocus: "always" }) as const;
