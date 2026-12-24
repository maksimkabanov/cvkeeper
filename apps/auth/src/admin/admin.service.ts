import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LIMITS_RESET_AUDIENCE,
  SHARING_BLOCK_AUDIENCE,
} from '@repo/common-auth';

import { InternalApiService } from '../internal-api.service';
import { AccountPlansService } from '../plans/account-plans.service';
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
    private readonly plans: AccountPlansService,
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
          sharingBlockedAt: true,
          limitsId: true,
        },
      }),
      this.prisma.user.count({ where: matching }),
    ]);
    const { items, nextCursor } = toPage(rows, limit);
    const plans = await this.plans.plansOf(items.map(limitsIdOf));
    return {
      items: items.map(({ limitsId, ...user }) => ({
        ...user,
        plans: plans.get(limitsIdOf({ id: user.id, limitsId })) ?? [],
      })) as AdminUserDto[],
      nextCursor,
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

  /**
   * Stops an account from sharing resumes, or allows it again. Told to the api
   * for the `limitsId` too, so deleting the account and signing up again does
   * not lift a block. When the api does not confirm, the request fails and the
   * admin tries again: repeating it is safe.
   */
  async setSharingBlocked(id: string, blocked: boolean): Promise<void> {
    const user = await findActiveUser(this.prisma, id);
    if (!user) throw new NotFoundException();
    for (const subject of new Set([limitsIdOf(user), id])) {
      const about = { subject, audience: SHARING_BLOCK_AUDIENCE };
      if (blocked) await this.api.put('/internal/sharing-block', about);
      else await this.api.delete('/internal/sharing-block', about);
    }
    await this.prisma.user.update({
      where: { id },
      data: { sharingBlockedAt: blocked ? new Date() : null },
    });
  }
}
