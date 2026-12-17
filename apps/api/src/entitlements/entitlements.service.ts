import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { LimitReachedException } from './limit-reached';
import { FlowLimit, FlowMetric, FREE_PLAN, PlanLimits } from './plans';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A counted use, kept to give it back if what it paid for fails. */
export type Use = { userId: string; metric: FlowMetric; periodStart: Date };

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
    const { profiles: limit } = await this.limitsOf(userId);
    const count = await tx.profileData.count({
      where: { createdById: userId },
    });
    if (count >= limit) throw new LimitReachedException('profiles', limit);
  }

  /**
   * Counts one use, or refuses it (403) with the time of the next one. The
   * period starts with its first use, not with the calendar. Call under
   * `UsersService.lockActive`, or parallel requests pass the limit together.
   */
  async spend(
    tx: Prisma.TransactionClient,
    userId: string,
    metric: FlowMetric,
  ): Promise<Use> {
    const { limit, days } = (await this.limitsOf(userId))[metric];
    const key = { userId, metric };
    const current = await this.currentPeriod(tx, key, days);

    if (current) {
      const { periodStart, value, end } = current;
      if (value >= limit) throw new LimitReachedException(metric, limit, end);
      await tx.usageCounter.update({
        where: { userId_metric: key },
        data: { value: { increment: 1 } },
      });
      return { ...key, periodStart };
    }

    const period = { periodStart: new Date(), value: 1 };
    await tx.usageCounter.upsert({
      where: { userId_metric: key },
      create: { ...key, ...period },
      update: period,
    });
    return { ...key, periodStart: period.periodStart };
  }

  /** What is left of a limit over time, to show before it is used. */
  async allowance(
    userId: string,
    metric: FlowMetric,
  ): Promise<FlowLimit & { remaining: number; availableAt?: Date }> {
    const { limit, days } = (await this.limitsOf(userId))[metric];
    const current = await this.currentPeriod(
      this.prisma,
      { userId, metric },
      days,
    );
    const remaining = Math.max(0, limit - (current?.value ?? 0));
    return {
      limit,
      days,
      remaining,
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

  /** Takes back a use that came to nothing, unless its period is over. */
  async giveBack(
    tx: Prisma.TransactionClient,
    { userId, metric, periodStart }: Use,
  ): Promise<void> {
    await tx.usageCounter.updateMany({
      where: { userId, metric, periodStart, value: { gt: 0 } },
      data: { value: { decrement: 1 } },
    });
  }
}
