import { BadRequestException } from '@nestjs/common';

import { ADMIN_PAGE_DEFAULT, AdminPageQueryDto } from './admin.dto';

/**
 * Position after the last account of a page, in the order of the list:
 * newest `createdAt` first, ties broken by `id` descending.
 */
type Cursor = { createdAt: Date; id: string };

export function encodeCursor({ createdAt, id }: Cursor): string {
  return Buffer.from(JSON.stringify([createdAt.toISOString(), id])).toString(
    'base64url',
  );
}

/** Reads a cursor from the client; a malformed one gets 400. */
export function decodeCursor(cursor: string): Cursor {
  const invalid = () => new BadRequestException('cursor is not valid');
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw invalid();
  }
  if (
    !Array.isArray(parsed) ||
    parsed.length !== 2 ||
    typeof parsed[0] !== 'string' ||
    typeof parsed[1] !== 'string' ||
    parsed[1] === ''
  ) {
    throw invalid();
  }
  const createdAt = new Date(parsed[0]);
  if (Number.isNaN(createdAt.getTime())) throw invalid();
  return { createdAt, id: parsed[1] };
}

/** What a query of a list needs to read one page. */
export function pageArgs(query: AdminPageQueryDto) {
  const limit = query.limit ?? ADMIN_PAGE_DEFAULT;
  const cursor = query.cursor ? decodeCursor(query.cursor) : undefined;
  return {
    limit,
    /** One more than asked for: tells whether there is a next page. */
    take: limit + 1,
    /** Condition for the rows after the cursor; empty on the first page. */
    after: cursor
      ? {
          OR: [
            { createdAt: { lt: cursor.createdAt } },
            { createdAt: cursor.createdAt, id: { lt: cursor.id } },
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
    nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
  };
}
