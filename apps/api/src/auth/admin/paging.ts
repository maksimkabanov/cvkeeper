import {
  decodePosition,
  encodePosition,
  PAGE_LIMIT_DEFAULT,
  type PageQueryDto,
} from '../../pagination/pagination';

/**
 * Position after the last account of a page, in the order of the list:
 * newest `createdAt` first, ties broken by `id` descending.
 */
type Cursor = { createdAt: Date; id: string };

/** What a query of a list needs to read one page. */
export function pageArgs(query: PageQueryDto) {
  const limit = query.limit ?? PAGE_LIMIT_DEFAULT;
  const cursor = query.cursor ? decodePosition(query.cursor) : undefined;
  return {
    limit,
    /** One more than asked for: tells whether there is a next page. */
    take: limit + 1,
    /** Condition for the rows after the cursor; empty on the first page. */
    after: cursor
      ? {
          OR: [
            { createdAt: { lt: cursor.time } },
            { createdAt: cursor.time, id: { lt: cursor.id } },
          ],
        }
      : {},
    orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
  };
}

/** Cuts the extra row off and names the next page. */
export function toPage<T extends Cursor>(rows: T[], limit: number) {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items,
    nextCursor:
      rows.length > limit && last
        ? encodePosition(last.createdAt, last.id)
        : null,
  };
}
