import { Injectable } from '@nestjs/common';
import type { FlowMetric } from '../entitlements/plans';
import { PrismaService } from '../prisma.service';
import { DAY_MS } from '../durations';

const IMPORT: FlowMetric = 'parses';
const PRINT: FlowMetric = 'prints';
const WEEK_MS = 7 * DAY_MS;

type AccountOfGroup = {
  /** What the answer is added up by. */
  group: string;
  id: string;
  /** Under which its uses are counted (`UsageCounter.userId`), maybe with those of a deleted account of the same email. */
  limitsId: string;
  createdAt: Date;
  deletedAt?: Date | null;
  /** Known from its sessions already. */
  returned: boolean;
};

type StepsOfGroup = {
  group: string;
  profiles: number;
  imports: number;
  prints: number;
  returned: number;
};

/**
 * How many accounts took each step, from what is stored anyway: nothing is
 * recorded for it. So a step whose trace was deleted is not seen: a deleted
 * profile, or counters an admin has reset.
 */
@Injectable()
export class ProductStepsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The totals of the site since a day, and the first day there are any. */
  async siteCounts(from: string) {
    const [rows, first] = await Promise.all([
      this.prisma.siteCount.findMany({
        where: { day: { gte: new Date(from) } },
      }),
      this.prisma.siteCount.findFirst({ orderBy: { day: 'asc' } }),
    ]);
    const dayText = (day: Date) => day.toISOString().slice(0, 10);
    return {
      since: first ? dayText(first.day) : null,
      counts: rows.map((row) => ({ ...row, day: dayText(row.day) })),
    };
  }

  async ofAccounts(accounts: AccountOfGroup[]): Promise<StepsOfGroup[]> {
    const ids = accounts.map(({ id }) => id);
    const limitsIds = accounts.map(({ limitsId }) => limitsId);
    const [profiles, preferences, counters] = await Promise.all([
      this.prisma.profileData.groupBy({
        by: ['createdById'],
        where: { createdById: { in: ids } },
        _max: { updatedAt: true },
      }),
      this.prisma.userPreferences.findMany({
        where: { userId: { in: ids } },
        select: { userId: true, updatedAt: true },
      }),
      // A use that was given back leaves a zero
      this.prisma.usageCounter.findMany({
        where: {
          userId: { in: limitsIds },
          metric: { in: [IMPORT, PRINT] },
          value: { gt: 0 },
        },
      }),
    ]);
    const saved = new Map(
      profiles.map(({ createdById, _max }) => [createdById, _max.updatedAt]),
    );
    const chosen = new Map(
      preferences.map(({ userId, updatedAt }) => [userId, updatedAt]),
    );
    const used = new Map(
      counters.map(({ userId, metric, periodStart }) => [
        `${metric} ${userId}`,
        periodStart,
      ]),
    );

    const groups = new Map<string, StepsOfGroup>();
    for (const account of accounts) {
      const { group, id, limitsId, createdAt, deletedAt, returned } = account;
      const weekLater = new Date(createdAt.getTime() + WEEK_MS);
      const steps = groups.get(group) ?? {
        group,
        profiles: 0,
        imports: 0,
        prints: 0,
        returned: 0,
      };
      groups.set(group, steps);
      const useOf = (metric: FlowMetric) => {
        const time = used.get(`${metric} ${limitsId}`);
        // The counter may be shared with another account of the same email
        const itsOwn =
          time && time >= createdAt && (!deletedAt || time < deletedAt);
        return itsOwn ? time : undefined;
      };
      const imported = useOf(IMPORT);
      const printed = useOf(PRINT);
      if (saved.has(id)) steps.profiles += 1;
      if (imported) steps.imports += 1;
      if (printed) steps.prints += 1;
      const traces = [saved.get(id), chosen.get(id), imported, printed];
      if (returned || traces.some((time) => time && time >= weekLater)) {
        steps.returned += 1;
      }
    }
    return [...groups.values()];
  }
}
