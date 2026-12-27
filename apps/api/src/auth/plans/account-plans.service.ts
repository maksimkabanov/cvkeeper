import { Injectable, NotFoundException } from '@nestjs/common';

import {
  type CompanyMembership,
  companyMembershipsOf,
} from '../../companies/company-accounts';
import { ManagerRole, PlanCode, Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma.service';
import { findActiveUser, limitsIdOf } from '../users';
import { AccountPlanDto, GivePlanDto, SeenPlanDto } from './account-plans.dto';
import { addDuration, DurationDto } from './duration';
import { assertPlanFits } from './plan-kind';
import { isCompanyPlan, planCodes, rankOf } from './plans';

/**
 * Who has which plan. Kept by `limitsId`, as the limits are. What a plan allows
 * is decided by `Entitlements`, which reads the same table.
 *
 * A company has the `limitsId` of its owner. The plans it has and those the owner
 * had alone stand there side by side: each change touches one kind only.
 */
@Injectable()
export class AccountPlansService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The plans of now by `limitsId`, the best of an account first; of an account
   * with a company those of both kinds.
   */
  async plansOf(limitsIds: string[]): Promise<Map<string, AccountPlanDto[]>> {
    const rows = await this.prisma.accountPlan.findMany({
      where: {
        limitsId: { in: limitsIds },
        OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
      },
    });
    rows.sort((a, b) => rankOf(b.plan) - rankOf(a.plan));
    const plans = new Map<string, AccountPlanDto[]>();
    for (const { limitsId, plan, endsAt } of rows) {
      plans.set(limitsId, [...(plans.get(limitsId) ?? []), { plan, endsAt }]);
    }
    return plans;
  }

  /** The plans of now the person was not told about yet, the best first. */
  async newPlansOf(limitsId: string): Promise<AccountPlanDto[]> {
    const rows = await this.prisma.accountPlan.findMany({
      where: {
        limitsId,
        seenAt: null,
        OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
      },
    });
    return rows
      .sort((a, b) => rankOf(b.plan) - rankOf(a.plan))
      .map(({ plan, endsAt }) => ({ plan, endsAt }));
  }

  /**
   * The person has read about the plan. One with another end was given since, and
   * stays new. Safe to repeat.
   */
  async markSeen(userId: string, { plan, endsAt }: SeenPlanDto): Promise<void> {
    const limitsId = await this.limitsIdOfUser(userId);
    await this.prisma.accountPlan.updateMany({
      where: { limitsId, plan, endsAt, seenAt: null },
      data: { seenAt: new Date() },
    });
  }

  /**
   * Gives the account, or the company it owns, this plan in place of all it had:
   * what the admin sets is what counts. Answers with the plans it has now.
   */
  async give(
    userId: string,
    { plan, duration }: GivePlanDto,
  ): Promise<AccountPlanDto[]> {
    const id = await this.limitsIdOfUser(userId);
    const endsAt = duration ? addDuration(new Date(), duration) : null;
    await this.change(userId, id, async (tx, limitsId, membership) => {
      assertPlanFits(plan, membership);
      await tx.accountPlan.deleteMany({
        where: { limitsId, plan: { in: planCodes(isCompanyPlan(plan)) } },
      });
      await tx.accountPlan.create({ data: { limitsId, plan, endsAt } });
      await closeRequests(tx, limitsId, plan);
    });
    return [{ plan, endsAt }];
  }

  /**
   * Leaves the account, or the company it owns, with Free. `plan` is one it was
   * seen with: it may have got a company since. A plan that waits for a company to
   * be made is taken too. Safe to repeat.
   */
  async takeAway(userId: string, plan: PlanCode): Promise<void> {
    const id = await this.limitsIdOfUser(userId);
    await this.change(userId, id, async (tx, limitsId, membership) => {
      if (membership || !isCompanyPlan(plan)) assertPlanFits(plan, membership);
      await tx.accountPlan.deleteMany({
        where: { limitsId, plan: { in: planCodes(isCompanyPlan(plan)) } },
      });
    });
  }

  /**
   * Adds the time of a plan to what the account has, in a transaction of the
   * caller. Nothing gets shorter or lower: the time
   * starts when this plan and every better one have ended, and what was left of
   * a lower plan then goes on after it. `false`, and nothing changes, when this
   * plan or a better one has no end.
   */
  async extend(
    tx: Prisma.TransactionClient,
    limitsId: string,
    plan: PlanCode,
    duration: DurationDto,
  ): Promise<boolean> {
    await lockPlans(tx, limitsId);
    const held = await tx.accountPlan.findMany({
      where: { limitsId, plan: { in: planCodes(isCompanyPlan(plan)) } },
    });
    let from = new Date();
    for (const { plan: other, endsAt } of held) {
      if (rankOf(other) < rankOf(plan)) continue;
      if (!endsAt) return false;
      if (endsAt > from) from = endsAt;
    }
    const endsAt = addDuration(from, duration);
    await tx.accountPlan.deleteMany({ where: { limitsId, plan } });
    await tx.accountPlan.create({ data: { limitsId, plan, endsAt } });
    for (const lower of held) {
      const left = lower.endsAt ? lower.endsAt.getTime() - from.getTime() : 0;
      if (rankOf(lower.plan) >= rankOf(plan) || left <= 0) continue;
      await tx.accountPlan.updateMany({
        where: { limitsId, plan: lower.plan },
        data: { endsAt: new Date(endsAt.getTime() + left) },
      });
    }
    await closeRequests(tx, limitsId, plan);
    return true;
  }

  private async limitsIdOfUser(userId: string): Promise<string> {
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new NotFoundException();
    return limitsIdOf(user);
  }

  private async change(
    userId: string,
    limitsId: string,
    work: (
      tx: Prisma.TransactionClient,
      limitsId: string,
      membership: CompanyMembership | undefined,
    ) => Promise<void>,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockPlans(tx, limitsId);
      const memberships = await companyMembershipsOf(tx, [userId]);
      await work(tx, limitsId, memberships.get(userId));
    });
  }
}

/**
 * Closes every open request of who got the plan, whatever plan it was for. One
 * of a company is for all its people, so theirs are closed too.
 */
async function closeRequests(
  tx: Prisma.TransactionClient,
  limitsId: string,
  plan: PlanCode,
): Promise<void> {
  const holders = await tx.account.findMany({
    where: { deletedAt: null, OR: [{ id: limitsId }, { limitsId }] },
    select: { id: true },
  });
  const userIds = holders.map(({ id }) => id);
  if (isCompanyPlan(plan)) {
    const companies = await tx.organizationManager.findMany({
      where: { userId: { in: userIds }, role: ManagerRole.OWNER },
      select: { organizationId: true },
    });
    const organizationId = {
      in: companies.map(({ organizationId }) => organizationId),
    };
    const people = await tx.user.findMany({
      where: { organizationId },
      select: { id: true },
    });
    userIds.push(...people.map(({ id }) => id));
  }
  await tx.planRequest.updateMany({
    where: { userId: { in: userIds }, closedAt: null },
    data: { closedAt: new Date() },
  });
}

/**
 * Call first in a transaction that changes plans: makes the changes of one
 * account wait for each other, by the lock of its row. Nothing here reads the
 * row. The previous release does: during a deploy it takes the same lock, and
 * it brings its copy of the plans up to date from an order not confirmed yet,
 * also after a return to it. With the table goes this row, and a
 * `pg_advisory_xact_lock` takes its place.
 */
async function lockPlans(
  tx: Prisma.TransactionClient,
  limitsId: string,
): Promise<void> {
  await tx.accountPlansOrder.createMany({
    data: [{ limitsId }],
    skipDuplicates: true,
  });
  await tx.accountPlansOrder.update({
    where: { limitsId },
    data: { version: { increment: 1 }, confirmed: false },
  });
}
