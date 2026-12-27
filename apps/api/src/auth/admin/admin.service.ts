import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LIMITS_RESET_AUDIENCE,
  SHARING_BLOCK_AUDIENCE,
} from '@repo/common-auth';

import { Feature } from '../../generated/client';
import { InternalApiService } from '../internal-api.service';
import { CompanyMembershipsService } from '../company/company-memberships.service';
import { AccountPlansService } from '../plans/account-plans.service';
import { isCompanyPlan } from '../plans/plans';
import { PrismaService } from '../../prisma.service';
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
    private readonly memberships: CompanyMembershipsService,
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
      this.prisma.account.findMany({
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
          features: true,
          limitsId: true,
        },
      }),
      this.prisma.account.count({ where: matching }),
    ]);
    const { items, nextCursor } = toPage(rows, limit);
    const [plans, companies] = await Promise.all([
      this.plans.plansOf(items.map(limitsIdOf)),
      this.memberships.ofMany(items.map(({ id }) => id)),
    ]);
    return {
      items: items.map(({ limitsId, ...user }) => {
        const held = plans.get(limitsIdOf({ id: user.id, limitsId })) ?? [];
        const found = companies?.get(user.id);
        return {
          ...user,
          // In a company those of a person count for nothing now; without one
          // a plan of a company waits for it
          plans: found ? held.filter(({ plan }) => isCompanyPlan(plan)) : held,
          ...(!companies && { company: null }),
          ...(found && {
            company: { name: found.company, owner: found.owner },
          }),
        };
      }) as AdminUserDto[],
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
    await this.prisma.account.update({
      where: { id },
      data: { sharingBlockedAt: blocked ? new Date() : null },
    });
  }

  /** Replaces the rare tools of an account; it has them from the next start of the app. */
  async setFeatures(id: string, features: Feature[]): Promise<void> {
    const { count } = await this.prisma.account.updateMany({
      where: { id, deletedAt: null },
      data: { features },
    });
    if (count === 0) throw new NotFoundException();
  }
}
