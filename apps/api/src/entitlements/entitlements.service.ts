import { Injectable } from '@nestjs/common';
import type { Account, AccountPlansOrder } from '@repo/common-auth';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { heldPlans, HeldPlans } from './held-plans';
import { LimitReachedDto, LimitReachedException } from './limit-reached';
import {
  FlowLimit,
  FlowMetric,
  INDIVIDUAL_PLANS,
  PlanLimits,
  StockMetric,
} from './plans';

type StockTables = Pick<Prisma.TransactionClient, 'profileData' | 'resumeLink'>;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A counted use, kept to give it back if what it paid for fails. `limitsId`
 * is the `UsageCounter.userId` it was counted under.
 */
export type Use = { limitsId: string; metric: FlowMetric; periodStart: Date };

/**
 * `UsageCounter.userId` of the counters of the whole service, which no new
 * account can escape. No cuid looks like it.
 */
export const SERVICE_LIMITS_ID = 'service';

/**
 * Makes the uses of one counter wait for each other. `UsersService.lockActive`
 * is not enough: the counter may be shared with the user's deleted accounts.
 */
const lockCounters = (tx: Prisma.TransactionClient, limitsId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`limits:${limitsId}`}, 0))`;

/**
 * The one place that knows what a user may do. Features ask it instead of
 * reading a plan.
 */
@Injectable()
export class Entitlements {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The limits of the account's plan now. The end of a plan needs no job: every
   * question looks at the clock. In a transaction pass it as `db`.
   */
  async limitsOf(
    account: Account,
    db: Pick<Prisma.TransactionClient, 'accountPlans'> = this.prisma,
  ): Promise<PlanLimits> {
    return INDIVIDUAL_PLANS[(await this.plansOf(account, db)).plan];
  }

  /** The plan the account has now, and what it has after that. */
  async plansOf(
    { limitsId }: Pick<Account, 'limitsId'>,
    db: Pick<Prisma.TransactionClient, 'accountPlans'> = this.prisma,
  ): Promise<HeldPlans> {
    const row = await db.accountPlans.findUnique({ where: { limitsId } });
    return heldPlans(row?.plans);
  }

  /**
   * Remembers what `auth` says of the plans of an account. Safe to repeat; an
   * order older than the one known changes nothing.
   */
  async setPlans({
    limitsId,
    plans,
    version,
  }: AccountPlansOrder): Promise<void> {
    const { count } = await this.prisma.accountPlans.createMany({
      data: [{ limitsId, plans, version }],
      skipDuplicates: true,
    });
    if (count) return;
    await this.prisma.accountPlans.updateMany({
      where: { limitsId, version: { lt: version } },
      data: { plans, version },
    });
  }

  /** How many of these the account has now. */
  async stockOf(
    { userId }: Pick<Account, 'userId'>,
    metric: StockMetric,
    db: StockTables = this.prisma,
  ): Promise<number> {
    const where = { createdById: userId };
    return metric === 'profiles'
      ? db.profileData.count({ where })
      : db.resumeLink.count({ where });
  }

  /**
   * Refuses (403) one more profile. Call under `UsersService.lockActive`, or
   * parallel requests pass the limit together.
   */
  async assertProfileRoom(
    tx: Prisma.TransactionClient,
    account: Account,
  ): Promise<void> {
    const refusal = await this.stockRefusal(tx, account, 'profiles');
    if (refusal) throw refusal;
  }

  /** The same for one more link to a resume. */
  async assertLinkRoom(
    tx: Prisma.TransactionClient,
    account: Account,
  ): Promise<void> {
    const refusal = await this.stockRefusal(tx, account, 'links');
    if (refusal) throw refusal;
  }

  private async stockRefusal(
    db: StockTables & Pick<Prisma.TransactionClient, 'accountPlans'>,
    account: Account,
    metric: StockMetric,
  ): Promise<LimitReachedException | undefined> {
    const limit = (await this.limitsOf(account, db))[metric];
    // At a limit that has gone down, as at the end of a plan, one has more
    return (await this.stockOf(account, metric, db)) >= limit
      ? new LimitReachedException(metric, limit)
      : undefined;
  }

  /**
   * The refusal that something using all these metrics would get now, to show
   * before it is tried. Counts nothing and promises nothing: the limits are
   * enforced by `assertProfileRoom` and `spend`.
   */
  async refusalOf(
    account: Account,
    metrics: (keyof PlanLimits)[],
  ): Promise<LimitReachedDto | undefined> {
    for (const metric of metrics) {
      const refusal =
        metric === 'profiles' || metric === 'links'
          ? await this.stockRefusal(this.prisma, account, metric)
          : await this.flowRefusal(account, metric);
      if (refusal) return refusal.getResponse() as LimitReachedDto;
    }
    return undefined;
  }

  private async flowRefusal(
    account: Account,
    metric: FlowMetric,
  ): Promise<LimitReachedException | undefined> {
    const { limit, remaining, availableAt } = await this.allowance(
      account,
      metric,
    );
    return remaining === 0
      ? new LimitReachedException(metric, limit, availableAt)
      : undefined;
  }

  /**
   * Counts one use under the account's `limitsId`, or refuses it (403) with
   * the time of the next one. The period starts with its first use, not with
   * the calendar. Call after `UsersService.lockActive`.
   */
  async spend(
    tx: Prisma.TransactionClient,
    account: Account,
    metric: FlowMetric,
  ): Promise<Use> {
    const { limitsId } = account;
    const flow = (await this.limitsOf(account, tx))[metric];
    const counted = await this.count(tx, limitsId, metric, flow);
    if ('refusedUntil' in counted) {
      throw new LimitReachedException(metric, flow.limit, counted.refusedUntil);
    }
    return { limitsId, metric, periodStart: counted.periodStart };
  }

  /**
   * Counts one use of the whole service, whoever makes it: a cap that new
   * accounts cannot get around. Answers when the next use is allowed instead,
   * as the caller decides how to refuse. Nothing is ever given back.
   */
  async spendServiceWide(
    tx: Prisma.TransactionClient,
    metric: FlowMetric,
    flow: FlowLimit,
  ): Promise<{ refusedUntil?: Date }> {
    const counted = await this.count(tx, SERVICE_LIMITS_ID, metric, flow);
    return 'refusedUntil' in counted ? counted : {};
  }

  /** One more use of a counter, or the end of its full period. */
  private async count(
    tx: Prisma.TransactionClient,
    limitsId: string,
    metric: FlowMetric,
    { limit, days }: FlowLimit,
  ): Promise<{ periodStart: Date } | { refusedUntil: Date }> {
    await lockCounters(tx, limitsId);
    const key = { userId: limitsId, metric };
    const current = await this.currentPeriod(tx, key, days);

    if (current) {
      const { periodStart, value, end } = current;
      if (value >= limit) return { refusedUntil: end };
      await tx.usageCounter.update({
        where: { userId_metric: key },
        data: { value: { increment: 1 } },
      });
      return { periodStart };
    }

    const period = { periodStart: new Date(), value: 1, days };
    await tx.usageCounter.upsert({
      where: { userId_metric: key },
      create: { ...key, ...period },
      update: period,
    });
    return { periodStart: period.periodStart };
  }

  /** What is left of a limit over time, to show before it is used. */
  async allowance(
    account: Account,
    metric: FlowMetric,
  ): Promise<
    FlowLimit & { remaining: number; renewsAt?: Date; availableAt?: Date }
  > {
    const { limit, days } = (await this.limitsOf(account))[metric];
    const current = await this.currentPeriod(
      this.prisma,
      { userId: account.limitsId, metric },
      days,
    );
    const remaining = Math.max(0, limit - (current?.value ?? 0));
    return {
      limit,
      days,
      remaining,
      ...(current && { renewsAt: current.end }),
      ...(current && remaining === 0 && { availableAt: current.end }),
    };
  }

  /** The counter, if its period still runs and is one of the plan of now. */
  private async currentPeriod(
    db: Pick<Prisma.TransactionClient, 'usageCounter'>,
    key: { userId: string; metric: FlowMetric },
    days: number,
  ) {
    const counter = await db.usageCounter.findUnique({
      where: { userId_metric: key },
    });
    // A period whose uses were all given back never started
    if (!counter || counter.value === 0) return undefined;
    if (counter.days !== null && counter.days !== days) return undefined;
    const end = new Date(counter.periodStart.getTime() + days * DAY_MS);
    return new Date() < end ? { ...counter, end } : undefined;
  }

  /**
   * Forgets every use counted under a `limitsId`. A job paid for before that
   * gives nothing back when it fails, as its period is gone. Safe to repeat.
   */
  async reset(limitsId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockCounters(tx, limitsId);
      await tx.usageCounter.deleteMany({ where: { userId: limitsId } });
    });
  }

  /** Takes back a use that came to nothing, unless its period is over. */
  async giveBack(
    tx: Prisma.TransactionClient,
    { limitsId, metric, periodStart }: Use,
  ): Promise<void> {
    await tx.usageCounter.updateMany({
      where: { userId: limitsId, metric, periodStart, value: { gt: 0 } },
      data: { value: { decrement: 1 } },
    });
  }
}
