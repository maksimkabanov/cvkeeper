import { Injectable, NotFoundException } from '@nestjs/common';

import { companyMembershipsOf } from '../../companies/company-accounts';
import { Entitlements } from '../../entitlements/entitlements.service';
import { Feature } from '../../generated/client';
import { AccountPlansService } from '../plans/account-plans.service';
import { isCompanyPlan } from '../plans/plans';
import { PrismaService } from '../../prisma.service';
import { UsersService } from '../../users/users.service';
import { findActiveUser, limitsIdOf, lockActiveUser } from '../users';
import { AdminUserDto, UsersPageDto, UsersQueryDto } from './admin.dto';
import { pageArgs, toPage } from './paging';

/** What the admin pages show of the accounts and do to them. */
@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: Entitlements,
    private readonly users: UsersService,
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
      companyMembershipsOf(
        this.prisma,
        items.map(({ id }) => id),
      ),
    ]);
    return {
      items: items.map(({ limitsId, ...user }) => {
        const held = plans.get(limitsIdOf({ id: user.id, limitsId })) ?? [];
        const found = companies.get(user.id);
        return {
          ...user,
          // In a company those of a person count for nothing now; without one
          // a plan of a company waits for it
          plans: found ? held.filter(({ plan }) => isCompanyPlan(plan)) : held,
          ...(found && {
            company: { name: found.company, owner: found.owner },
          }),
        };
      }) as AdminUserDto[],
      nextCursor,
      total,
    };
  }

  /** Forgets what the account used of its limits over time. */
  async resetLimits(id: string): Promise<void> {
    const user = await findActiveUser(this.prisma, id);
    if (!user) throw new NotFoundException();
    await this.entitlements.reset(limitsIdOf(user));
  }

  /**
   * Stops an account from sharing resumes, or allows it again. Kept for the
   * `limitsId` too, so deleting the account and signing up again does not lift a
   * block. Safe to repeat.
   */
  async setSharingBlocked(id: string, blocked: boolean): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await lockActiveUser(tx, id);
      if (!user) throw new NotFoundException();
      await tx.account.update({
        where: { id },
        data: { sharingBlockedAt: blocked ? new Date() : null },
      });
      for (const userId of new Set([limitsIdOf(user), id])) {
        await this.users.setSharingBlocked(userId, blocked, tx);
      }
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
