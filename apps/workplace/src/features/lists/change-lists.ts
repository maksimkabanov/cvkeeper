import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/react-query";
import { putQueryData } from "../queries/query-changes";
import type { Page } from "./infinite-list";

/** Changes the items of the paged lists under `prefix` that are loaded; a list none of whose items `concerns` stays as it is. */
export function changeLists<T>(
  client: QueryClient,
  prefix: QueryKey,
  change: (items: T[]) => T[],
  concerns: (item: T) => boolean = () => true,
) {
  for (const { queryKey, state } of client.getQueryCache().findAll({ queryKey: prefix })) {
    // Under the key of the profiles there are other answers too
    const pages = (state.data as InfiniteData<Page<T>> | undefined)?.pages;
    // A change drops a page on its way, so only where there is something to change
    if (!pages?.some(({ items }) => items.some(concerns))) continue;
    putQueryData<InfiniteData<Page<T>>>(
      client,
      queryKey,
      (known) => known && { ...known, pages: known.pages.map((page) => ({ ...page, items: change(page.items) })) },
    );
  }
}
