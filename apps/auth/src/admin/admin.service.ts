import { Injectable, NotFoundException } from '@nestjs/common';
import { LIMITS_RESET_AUDIENCE } from '@repo/common-auth';

import { InternalApiService } from '../internal-api.service';
import { PrismaService } from '../prisma.service';
import { findActiveUser, limitsIdOf } from '../users';
import { AdminUserDto, UsersPageDto, UsersQueryDto } from './admin.dto';
import { pageArgs, toPage } from './paging';

/** What the admin pages show of the accounts and do to them. */
@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
  ) {}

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

  /**
   * Has the api forget what the account used of its limits over time. Unlike
   * a deletion it is not repeated: when the api does not confirm, the request
   * fails and the admin tries again.
   */
  async resetLimits(id: string): Promise<void> {
    const user = await findActiveUser(this.prisma, id);
    if (!user) throw new NotFoundException();
    await this.api.delete('/internal/usage', {
      subject: limitsIdOf(user),
      audience: LIMITS_RESET_AUDIENCE,
    });
  }
}
