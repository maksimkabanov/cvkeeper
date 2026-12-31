import { Prisma } from '../generated/client';
import { DAY_MS } from '../durations';
import { LimitReachedException } from './limit-reached';
import type { FlowLimit, FlowMetric } from './plans';

type CounterTable = Pick<Prisma.TransactionClient, 'usageCounter'>;

/**
 * A counted use, kept to give it back if what it paid for fails. `limitsId`
 * is the `UsageCounter.userId` it was counted under.
 */
export type Use = {
  limitsId: string;
  metric: FlowMetric;
  periodStart: Date;
  /** The employee whose share it took too, see `countersOf`. */
  shareOfId?: string;
};

/** `UsageCounter.userId` of what the employees of a company use all together, and of what one does. */
export const employeesCounter = (limitsId: string) => `employees:${limitsId}`;
export const employeeCounter = (employeeId: string) => `employee:${employeeId}`;

/** One of the counters a use counts in, with its limit. */
export type Counter = {
  userId: string;
  flow: FlowLimit;
  /** Its period is the one of the counter of the company. */
  withCompany?: true;
};

/**
 * `UsageCounter.userId` of the counters of the whole service, which no new
 * account can escape. No cuid looks like it.
 */
export const SERVICE_LIMITS_ID = 'service';

/**
 * Makes the uses of one counter wait for each other. `UsersService.lockActive`
 * is not enough: the counter may be shared with the user's deleted accounts.
 */
export const lockCounters = (tx: Prisma.TransactionClient, limitsId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`limits:${limitsId}`}, 0))`;

/** The same for many counters at once, in this order. */
export const lockAllCounters = (
  tx: Prisma.TransactionClient,
  limitsIds: string[],
) =>
  tx.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtextextended('limits:' || id, 0))
    FROM unnest(${limitsIds}::text[]) AS id`;

type Period = { value: number; periodStart: Date; end: Date };

export type Allowance = FlowLimit & {
  remaining: number;
  renewsAt?: Date;
  availableAt?: Date;
};

/** One more use of a counter, or the end of its full period; `startedAt` is the only period that counts. */
export async function countUse(
  tx: Prisma.TransactionClient,
  limitsId: string,
  metric: FlowMetric,
  { limit, days }: FlowLimit,
  startedAt?: Date,
): Promise<{ periodStart: Date; refusedUntil?: Date }> {
  await lockCounters(tx, limitsId);
  const key = { userId: limitsId, metric };
  const current = await currentPeriod(tx, key, days, startedAt);

  if (current) {
    const { periodStart, value, end } = current;
    if (value >= limit) return { periodStart, refusedUntil: end };
    await tx.usageCounter.update({
      where: { userId_metric: key },
      data: { value: { increment: 1 } },
    });
    return { periodStart };
  }

  const period = { periodStart: startedAt ?? new Date(), value: 1, days };
  await tx.usageCounter.upsert({
    where: { userId_metric: key },
    create: { ...key, ...period },
    update: period,
  });
  return { periodStart: period.periodStart };
}

/** The running period of each counter. */
export async function periodsOf(
  db: CounterTable,
  counters: Counter[],
  metric: FlowMetric,
): Promise<(Period | undefined)[]> {
  const periods: (Period | undefined)[] = [];
  for (const { userId, flow, withCompany } of counters) {
    const key = { userId, metric };
    periods.push(
      withCompany && !periods[0]
        ? undefined
        : await currentPeriod(
            db,
            key,
            flow.days,
            withCompany && periods[0]?.periodStart,
          ),
    );
  }
  return periods;
}

/** The counter, if its period still runs and is one of the plan of now. */
async function currentPeriod(
  db: CounterTable,
  key: { userId: string; metric: FlowMetric },
  days: number,
  startedAt?: Date,
): Promise<Period | undefined> {
  const counter = await db.usageCounter.findUnique({
    where: { userId_metric: key },
  });
  if (!counter) return undefined;
  const { value, periodStart } = counter;
  if (startedAt && periodStart.getTime() !== startedAt.getTime()) {
    return undefined;
  }
  const end = endOf(counter, days);
  return end && { value, periodStart, end };
}

/** Takes back a use that came to nothing, unless its period is over. */
export async function giveBackUse(
  tx: Prisma.TransactionClient,
  { limitsId, metric, periodStart, shareOfId }: Use,
): Promise<void> {
  const { count } = await tx.usageCounter.updateMany({
    where: { userId: limitsId, metric, periodStart, value: { gt: 0 } },
    data: { value: { decrement: 1 } },
  });
  // Nothing of the shares either: its period is over, or it was paid with something else
  if (count === 0) return;
  await takeBack(tx, sharesOf(limitsId, shareOfId), metric);
}

/** One use less in each of these counters, whatever their period. */
export async function takeBack(
  tx: Prisma.TransactionClient,
  counters: string[],
  metric: FlowMetric,
): Promise<void> {
  for (const userId of counters) {
    await tx.usageCounter.updateMany({
      where: { userId, metric, value: { gt: 0 } },
      data: { value: { decrement: 1 } },
    });
  }
}

/** Refused by any of the counters, until the last of them has room again. */
export function refusalBy(
  metric: FlowMetric,
  counters: Counter[],
  refusals: (Date | undefined)[],
): LimitReachedException | undefined {
  const until = refusals.flatMap((date) => date?.getTime() ?? []);
  if (until.length === 0) return undefined;
  const last = counters.length - 1;
  return new LimitReachedException(
    metric,
    counters[last].flow.limit,
    new Date(Math.max(...until)),
    refusals[last] === undefined,
  );
}

export function allowanceOf(
  counters: Counter[],
  periods: (Period | undefined)[],
): Allowance {
  const left = counters.map(({ flow }, index) =>
    Math.max(0, flow.limit - (periods[index]?.value ?? 0)),
  );
  const remaining = Math.min(...left);
  // The last one is of the account itself; the next use needs room in all
  const last = counters.length - 1;
  const { limit, days } = counters[last].flow;
  const full = periods.flatMap((period, index) =>
    period && left[index] === 0 ? period.end.getTime() : [],
  );
  const own = periods[last];
  return {
    limit,
    days,
    remaining,
    ...(own && { renewsAt: own.end }),
    ...(full.length > 0 && { availableAt: new Date(Math.max(...full)) }),
  };
}

/** The counters a use of an employee took besides the one of the company. */
export const sharesOf = (limitsId: string, shareOfId: string | undefined) =>
  shareOfId ? [employeesCounter(limitsId), employeeCounter(shareOfId)] : [];

/** What a counter holds in its period of `days`, 0 when none runs: `endOf` for a query in SQL. Change both together. */
export const usedSql = (
  counter: Prisma.Sql,
  metric: FlowMetric,
  days: number,
) =>
  Prisma.sql`coalesce((SELECT u.value FROM "UsageCounter" u
    WHERE u."userId" = ${counter} AND u.metric = ${metric}
      AND coalesce(u.days, ${days}::int) = ${days}::int
      AND u."periodStart" > (now() AT TIME ZONE 'UTC') - make_interval(days => ${days}::int)), 0)`;

/** The end of the period of a counter; undefined when none of `days` runs. */
export function endOf(
  counter: { value: number; days: number | null; periodStart: Date },
  days: number,
): Date | undefined {
  // A period whose uses were all given back never started
  if (counter.value === 0) return undefined;
  if (counter.days !== null && counter.days !== days) return undefined;
  const end = new Date(counter.periodStart.getTime() + days * DAY_MS);
  return new Date() < end ? end : undefined;
}
