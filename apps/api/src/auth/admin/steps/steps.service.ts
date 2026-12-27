import { Injectable } from '@nestjs/common';
import { PRODUCT_STEPS_AUDIENCE } from '@repo/common-auth';

import { InternalApiService } from '../../internal-api.service';
import { PrismaService } from '../../../prisma.service';
import { limitsIdOf } from '../../users';
import {
  endOf,
  lastPeriods,
  periodOf,
  WEEK_MS,
  type PeriodLength,
} from './periods';
import type { StepsDto, StepsRowDto } from './steps.dto';

/** Accounts in one question: the api takes no more, and the body stays small. */
const ACCOUNTS_AT_ONCE = 2000;

/** What the api answers, see `apps/api/src/product-steps`. */
type SiteCounts = {
  since: string | null;
  counts: { day: string; event: string; source: string; count: number }[];
};
type StepsOfGroup = {
  group: string;
  profiles: number;
  imports: number;
  prints: number;
  returned: number;
};

/** How far people get. `api` knows what an account did, this service when it was made. */
@Injectable()
export class StepsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
  ) {}

  async table(by: PeriodLength): Promise<StepsDto> {
    const now = new Date();
    const periods = lastPeriods(now, by);
    const start = new Date(periods.at(-1)!);
    const [site, accounts, unconfirmed] = await Promise.all([
      this.ask<SiteCounts>('site-counts', { from: periods.at(-1) }),
      this.accountsSince(start),
      this.prisma.unconfirmedAccounts.findMany({
        where: { day: { gte: start } },
      }),
    ]);

    const rows = new Map<string, StepsRowDto>(
      periods.map((from) => {
        const counted =
          site.since !== null && endOf(from, by) > new Date(site.since);
        const aWeekPassed = endOf(from, by).getTime() + WEEK_MS <= +now;
        return [
          from,
          {
            from,
            visits: counted ? 0 : null,
            signUpForms: counted ? 0 : null,
            accounts: 0,
            confirmed: 0,
            profiles: 0,
            imports: 0,
            prints: 0,
            returned: aWeekPassed ? 0 : null,
          },
        ];
      }),
    );

    const sources = new Map<string, number>();
    for (const { day, event, source, count } of site.counts) {
      const row = rows.get(periodOf(new Date(day), by));
      if (!row) continue;
      if (event === 'visit') {
        row.visits = (row.visits ?? 0) + count;
        sources.set(source, (sources.get(source) ?? 0) + count);
      } else if (event === 'signUpForm') {
        row.signUpForms = (row.signUpForms ?? 0) + count;
      }
    }
    for (const { day, count } of unconfirmed) {
      const row = rows.get(periodOf(day, by));
      if (row) row.accounts += count;
    }
    for (const { createdAt, emailVerified } of accounts) {
      const row = rows.get(periodOf(createdAt, by));
      if (!row) continue;
      row.accounts += 1;
      if (emailVerified) row.confirmed += 1;
    }

    for (let at = 0; at < accounts.length; at += ACCOUNTS_AT_ONCE) {
      const answer = await this.ask<StepsOfGroup[]>('accounts', {
        accounts: accounts
          .slice(at, at + ACCOUNTS_AT_ONCE)
          .map(({ id, limitsId, createdAt, deletedAt, returned }) => ({
            group: periodOf(createdAt, by),
            id,
            limitsId: limitsIdOf({ id, limitsId }),
            createdAt,
            deletedAt,
            returned,
          })),
      });
      for (const { group, profiles, imports, prints, returned } of answer) {
        const row = rows.get(group);
        if (!row) continue;
        row.profiles += profiles;
        row.imports += imports;
        row.prints += prints;
        if (row.returned !== null) row.returned += returned;
      }
    }

    return {
      rows: [...rows.values()],
      sources: [...sources]
        .map(([source, visits]) => ({ source, visits }))
        .sort((a, b) => b.visits - a.visits),
    };
  }

  /**
   * The accounts made since a day, deleted ones too, and whether a session of
   * theirs was used a week after that. Ended sessions are deleted, so `api` adds what it knows.
   */
  private async accountsSince(start: Date) {
    const [accounts, sessions] = await Promise.all([
      this.prisma.account.findMany({
        where: { createdAt: { gte: start } },
        select: {
          id: true,
          limitsId: true,
          createdAt: true,
          deletedAt: true,
          emailVerified: true,
        },
      }),
      // Every use of a session makes a new token
      this.prisma.refreshToken.findMany({
        where: { createdAt: { gte: new Date(start.getTime() + WEEK_MS) } },
        select: { userId: true, createdAt: true },
      }),
    ]);
    const lastSeen = new Map<string, number>();
    for (const { userId, createdAt } of sessions) {
      const seen = lastSeen.get(userId) ?? 0;
      lastSeen.set(userId, Math.max(seen, createdAt.getTime()));
    }
    return accounts.map((account) => ({
      ...account,
      returned:
        (lastSeen.get(account.id) ?? 0) >=
        account.createdAt.getTime() + WEEK_MS,
    }));
  }

  private ask<T>(what: 'site-counts' | 'accounts', body: object): Promise<T> {
    return this.api.ask<T>(`/internal/product-steps/${what}`, body, {
      subject: 'product-steps',
      audience: PRODUCT_STEPS_AUDIENCE,
    });
  }
}
