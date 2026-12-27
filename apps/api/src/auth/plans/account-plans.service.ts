import { Injectable, NotFoundException } from '@nestjs/common';

import { PlanCode, Prisma } from '../../generated/client';
import { CompanyMembershipsService } from '../company/company-memberships.service';
import { PrismaService } from '../../prisma.service';
import { findActiveUser, limitsIdOf } from '../users';
import { AccountPlanDto, GivePlanDto, SeenPlanDto } from './account-plans.dto';
import { addDuration, DurationDto } from './duration';
import { PlansDeliveryService } from './plans-delivery.service';
import { assertPlanFits } from './plan-kind';
import { isCompanyPlan, planCodes, rankOf } from './plans';

/**
 * Who has which plan. Kept by `limitsId`, as the limits are. What a plan allows
 * is decided by `Entitlements` of the api, which is told every change.
 *
 * A company has the `limitsId` of its owner. The plans it has and those the owner
 * had alone stand there side by side: each change touches one kind only.
 */
@Injectable()
export class AccountPlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delivery: PlansDeliveryService,
    private readonly memberships: CompanyMembershipsService,
  ) {}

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
    assertPlanFits(plan, await this.memberships.of(userId));
    const endsAt = duration ? addDuration(new Date(), duration) : null;
    await this.change(id, async (tx, limitsId) => {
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
    const membership = await this.memberships.of(userId);
    if (membership || !isCompanyPlan(plan)) assertPlanFits(plan, membership);
    await this.change(id, async (tx, limitsId) => {
      await tx.accountPlan.deleteMany({
        where: { limitsId, plan: { in: planCodes(isCompanyPlan(plan)) } },
      });
    });
  }

  /**
   * Adds the time of a plan to what the account has, in a transaction of the
   * caller, who calls `tell` after it. Nothing gets shorter or lower: the time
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
    await startChange(tx, limitsId);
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

  /**
   * Tells the api a committed change. Awaited, so the new limits hold by the
   * time of the answer; when the api is away, the order is repeated and the
   * change stays.
   */
  tell(limitsId: string): Promise<void> {
    return this.delivery.deliver(limitsId);
  }

  private async limitsIdOfUser(userId: string): Promise<string> {
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new NotFoundException();
    return limitsIdOf(user);
  }

  /** Changes the plans of an account and tells the api. */
  private async change(
    limitsId: string,
    work: (tx: Prisma.TransactionClient, limitsId: string) => Promise<void>,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await startChange(tx, limitsId);
      await work(tx, limitsId);
    });
    await this.tell(limitsId);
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
    const companies = await tx.company.findMany({
      where: { ownerId: { in: userIds } },
      select: { id: true },
    });
    const people = await tx.account.findMany({
      where: { companyId: { in: companies.map(({ id }) => id) } },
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
 * Call first in a transaction that changes plans: writes the order for the api
 * and makes the changes of one account wait for each other, by the lock of its
 * row.
 */
async function startChange(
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
