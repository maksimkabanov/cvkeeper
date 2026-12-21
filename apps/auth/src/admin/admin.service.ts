import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma.service';
import { AdminUserDto, UsersPageDto, UsersQueryDto } from './admin.dto';
import { pageArgs, toPage } from './paging';

/** Reads the accounts for the admin pages. */
@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A page of the accounts that are not deleted (a deleted one keeps neither
   * name nor email), newest first, and how many match the search in all.
   */
  async usersPage(query: UsersQueryDto): Promise<UsersPageDto> {
    const { limit, take, after, orderBy } = pageArgs(query);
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
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { AND: [matching, after] },
        orderBy,
        take,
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
    return {
      ...toPage(rows as AdminUserDto[], limit),
      total,
    };
  }
}
