import { BadRequestException } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** Items in a page when the client names no `limit`: enough for most users. */
export const PAGE_LIMIT_DEFAULT = 50;
/** Most items a client may ask for in one page. */
export const PAGE_LIMIT_MAX = 100;

/** Room for the longest names a cursor of an ordered list may hold. */
const CURSOR_MAX_LENGTH = 4000;

/** `?limit=&cursor=` of a list endpoint. */
export class PageQueryDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: PAGE_LIMIT_MAX,
    default: PAGE_LIMIT_DEFAULT,
    description: 'Most items to return',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGE_LIMIT_MAX)
  limit?: number;

  @ApiPropertyOptional({
    maxLength: CURSOR_MAX_LENGTH,
    description: '`nextCursor` of the previous page; omit for the first page',
  })
  @IsOptional()
  @IsString()
  @MaxLength(CURSOR_MAX_LENGTH)
  cursor?: string;
}

const SEARCH_MAX_LENGTH = 200;

/** `?limit=&cursor=&q=` of a list endpoint that is searched, see `everyWord`. */
export class SearchPageQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    maxLength: SEARCH_MAX_LENGTH,
    description: 'Only records with every word of it, in any case',
  })
  @IsOptional()
  @IsString()
  @MaxLength(SEARCH_MAX_LENGTH)
  q?: string;
}

/**
 * Position after the last item of a page, in the order every list uses:
 * newest `updatedAt` first, ties broken by `id` descending.
 */
type Cursor = { updatedAt: Date; id: string };

export const encodeCursor = ({ updatedAt, id }: Cursor): string =>
  encodePosition(updatedAt, id);

/** Reads a cursor from the client; a malformed one gets 400. */
export function decodeCursor(cursor: string): Cursor {
  const { time, id } = decodePosition(cursor);
  return { updatedAt: time, id };
}

/** The cursor of a list in the order of a time and an id. */
export const encodePosition = (time: Date, id: string): string =>
  Buffer.from(JSON.stringify([time.toISOString(), id])).toString('base64url');

/** What `encodePosition` wrote; anything else gets 400. */
export function decodePosition(cursor: string): { time: Date; id: string } {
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
    parsed[1] === '' ||
    // Postgres refuses a parameter that holds a NUL
    parsed[1].includes('\0')
  ) {
    throw invalid();
  }
  const time = new Date(parsed[0]);
  if (Number.isNaN(time.getTime())) throw invalid();
  return { time, id: parsed[1] };
}

/** What a list query needs: rows to take (one extra) and where to start. */
export function pageArgs(query: PageQueryDto) {
  const limit = query.limit ?? PAGE_LIMIT_DEFAULT;
  return {
    limit,
    take: limit + 1,
    after: query.cursor === undefined ? undefined : decodeCursor(query.cursor),
  };
}

/**
 * Prisma `where` part for rows after `after` in the list order
 * (`updatedAt desc, id desc`).
 */
export function afterCursor(after: Cursor | undefined) {
  if (!after) return {};
  return {
    OR: [
      { updatedAt: { lt: after.updatedAt } },
      { updatedAt: after.updatedAt, id: { lt: after.id } },
    ],
  };
}

/** Prisma `orderBy` of every list. */
export const LIST_ORDER = [
  { updatedAt: 'desc' as const },
  { id: 'desc' as const },
];

export type Page<T> = { items: T[]; nextCursor: string | null };

/**
 * Cuts the extra row a query took to learn whether there is a next page,
 * and points the cursor after the last item kept.
 */
export function toPage<T extends Cursor>(rows: T[], limit: number): Page<T> {
  const items = rows.slice(0, limit);
  const last = items[items.length - 1];
  return {
    items,
    nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
  };
}
