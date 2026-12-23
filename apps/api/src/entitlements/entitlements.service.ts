import { Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { LimitReachedDto, LimitReachedException } from './limit-reached';
import {
  FlowLimit,
  FlowMetric,
  FREE_PLAN,
  PlanLimits,
  StockMetric,
} from './plans';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A counted use, kept to give it back if what it paid for fails. `limitsId`
 * is the `UsageCounter.userId` it was counted under.
 */
export type Use = { limitsId: string; metric: FlowMetric; periodStart: Date };

/**
 * Makes the uses of one counter wait for each other. `UsersService.lockActive`
 * is not enough: the counter may be shared with the user's deleted accounts.
 */
/**
 * `UsageCounter.userId` of the counters of the whole service, which no new
 * account can escape. No cuid looks like it.
 */
export const SERVICE_LIMITS_ID = 'service';

const lockCounters = (tx: Prisma.TransactionClient, limitsId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`limits:${limitsId}`}, 0))`;

/**
 * The one place that knows what a user may do. Features ask it instead of
 * reading a plan, so plans can come without changing them.
 */
@Injectable()
export class Entitlements {
  constructor(private readonly prisma: PrismaService) {}

  /** The limits of the user's plan: the same for everyone until plans exist. */
  limitsOf(userId: string): Promise<PlanLimits> {
    void userId;
    return Promise.resolve(FREE_PLAN);
  }

  /**
   * Refuses (403) one more profile. Call under `UsersService.lockActive`, or
   * parallel requests pass the limit together.
   */
  async assertProfileRoom(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const refusal = await this.stockRefusal(tx, userId, 'profiles');
    if (refusal) throw refusal;
  }

  /** The same for one more link to a resume. */
  async assertLinkRoom(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const refusal = await this.stockRefusal(tx, userId, 'links');
    if (refusal) throw refusal;
  }

  private async stockRefusal(
    db: Pick<Prisma.TransactionClient, 'profileData' | 'resumeLink'>,
    userId: string,
    metric: StockMetric,
  ): Promise<LimitReachedException | undefined> {
    const limit = (await this.limitsOf(userId))[metric];
    const where = { createdById: userId };
    const count =
      metric === 'profiles'
        ? await db.profileData.count({ where })
        : await db.resumeLink.count({ where });
    return count >= limit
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
          ? await this.stockRefusal(this.prisma, account.userId, metric)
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
    { userId, limitsId }: Account,
    metric: FlowMetric,
  ): Promise<Use> {
    const flow = (await this.limitsOf(userId))[metric];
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

    const period = { periodStart: new Date(), value: 1 };
    await tx.usageCounter.upsert({
      where: { userId_metric: key },
      create: { ...key, ...period },
      update: period,
    });
    return { periodStart: period.periodStart };
  }

  /** What is left of a limit over time, to show before it is used. */
  async allowance(
    { userId, limitsId }: Account,
    metric: FlowMetric,
  ): Promise<
    FlowLimit & { remaining: number; renewsAt?: Date; availableAt?: Date }
  > {
    const { limit, days } = (await this.limitsOf(userId))[metric];
    const current = await this.currentPeriod(
      this.prisma,
      { userId: limitsId, metric },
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

  /** The counter, if its period still runs. */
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
