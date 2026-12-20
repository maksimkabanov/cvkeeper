import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma.service';
import {
  AdminUserDto,
  USERS_PAGE_DEFAULT,
  UsersPageDto,
  UsersQueryDto,
} from './admin.dto';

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

/** Reads the accounts for the admin pages. */
@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A page of the accounts that are not deleted (a deleted one keeps neither
   * name nor email), newest first, and how many match the search in all.
   */
  async usersPage(query: UsersQueryDto): Promise<UsersPageDto> {
    const limit = query.limit ?? USERS_PAGE_DEFAULT;
    const search = query.search?.trim();
    const matching = {
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const after = query.cursor ? decodeCursor(query.cursor) : undefined;
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where: after
          ? {
              AND: [
                matching,
                {
                  OR: [
                    { createdAt: { lt: after.createdAt } },
                    { createdAt: after.createdAt, id: { lt: after.id } },
                  ],
                },
              ],
            }
          : matching,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count({ where: matching }),
    ]);
    const items = rows.slice(0, limit) as AdminUserDto[];
    const last = items.at(-1);
    return {
      items,
      nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
      total,
    };
  }
}
