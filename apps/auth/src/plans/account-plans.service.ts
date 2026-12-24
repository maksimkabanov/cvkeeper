import { Injectable, NotFoundException } from '@nestjs/common';

import { PlanCode, Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { findActiveUser, limitsIdOf } from '../users';
import { AccountPlanDto, GivePlanDto } from './account-plans.dto';
import { addDuration, DurationDto } from './duration';
import { PlansDeliveryService } from './plans-delivery.service';
import { PLANS } from './plans';

const rankOf = (code: string) => PLANS.findIndex(({ plan }) => plan === code);

/**
 * Who has which plan. Kept by `limitsId`, as the limits are. What a plan allows
 * is decided by `Entitlements` of the api, which is told every change.
 */
@Injectable()
export class AccountPlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delivery: PlansDeliveryService,
  ) {}

  /** The plans of now by `limitsId`, the best of an account first. */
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

  /**
   * Gives the account this plan in place of all it had: what the admin sets is
   * what counts. Answers with the plans it has now.
   */
  async give(
    userId: string,
    { plan, duration }: GivePlanDto,
  ): Promise<AccountPlanDto[]> {
    const endsAt = duration ? addDuration(new Date(), duration) : null;
    await this.change(
      await this.limitsIdOfUser(userId),
      async (tx, limitsId) => {
        await tx.accountPlan.deleteMany({ where: { limitsId } });
        await tx.accountPlan.create({ data: { limitsId, plan, endsAt } });
      },
    );
    return [{ plan, endsAt }];
  }

  /** Leaves the account with Free. Safe to repeat. */
  async takeAway(userId: string): Promise<void> {
    await this.change(
      await this.limitsIdOfUser(userId),
      async (tx, limitsId) => {
        await tx.accountPlan.deleteMany({ where: { limitsId } });
      },
    );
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
    const held = await tx.accountPlan.findMany({ where: { limitsId } });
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
