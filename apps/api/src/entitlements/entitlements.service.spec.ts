import { Test } from '@nestjs/testing';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { Entitlements } from './entitlements.service';
import { SERVICE_LIMITS_ID } from './usage-counters';
import { INDIVIDUAL_PLANS, type PlanLimits } from './plans';

/** A user whose earlier account of the same email was deleted. */
const ACCOUNT = { userId: 'user-2', limitsId: 'user-1' };
const NOW = new Date('2026-12-17T10:00:00.000Z');
const WEEK_LATER = new Date('2026-12-24T10:00:00.000Z');

type Counter = {
  userId: string;
  metric: string;
  days: number | null;
  periodStart: Date;
  value: number;
};

/** Keeps the one counter these tests use, as the database would. */
function createCounterTable() {
  let row: Counter | null = null;
  return {
    row: () => row,
    clear: () => {
      row = null;
    },
    findUnique: () => Promise.resolve(row && { ...row }),
    update: () => {
      row!.value += 1;
      return Promise.resolve(row);
    },
    upsert: ({
      create,
      update,
    }: {
      create: Counter;
      update: Partial<Counter>;
    }) => {
      row = row ? { ...row, ...update } : { ...create };
      return Promise.resolve(row);
    },
    deleteMany: ({ where }: { where: { userId: { in: string[] } } }) => {
      const found = row !== null && where.userId.in.includes(row.userId);
      if (found) row = null;
      return Promise.resolve({ count: found ? 1 : 0 });
    },
    updateMany: ({ where }: { where: { periodStart: Date } }) => {
      const found =
        row !== null &&
        row.value > 0 &&
        row.periodStart.getTime() === where.periodStart.getTime();
      if (found) row!.value -= 1;
      return Promise.resolve({ count: found ? 1 : 0 });
    },
  };
}

describe('Entitlements', () => {
  let service: Entitlements;
  const profileData = { count: jest.fn() };
  const usageCounter = createCounterTable();
  const $executeRaw = jest.fn();
  const prisma = {
    profileData,
    usageCounter,
    accountPlan: { findMany: () => Promise.resolve([]) },
    user: { findUnique: () => Promise.resolve(null) },
    employee: { findMany: () => Promise.resolve([]) },
    $executeRaw,
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };
  const tx = prisma as unknown as Prisma.TransactionClient;
  const limits: PlanLimits = {
    profiles: 2,
    links: 5,
    parses: { limit: 2, days: 7 },
    parseAttempts: { limit: 3, days: 1 },
    aiActions: { limit: 3, days: 30 },
    aiAttempts: { limit: 5, days: 1 },
    prints: { limit: 20, days: 30 },
    sharedPrints: { limit: 2, days: 1 },
  };

  /** The limits of the free plan, which the user has. */
  const havePlan = (plan: PlanLimits) =>
    jest.replaceProperty(INDIVIDUAL_PLANS as Record<string, unknown>, 'FREE', {
      ...plan,
      names: 3,
    });

  const spend = () => service.spend(tx, ACCOUNT, 'parses');

  beforeEach(async () => {
    jest.useFakeTimers({ now: NOW });
    usageCounter.clear();
    const moduleRef = await Test.createTestingModule({
      providers: [Entitlements, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(Entitlements);
    havePlan(limits);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('allows profiles up to the limit of the plan', async () => {
    profileData.count.mockResolvedValue(1);
    await service.assertProfileRoom(tx, ACCOUNT);

    profileData.count.mockResolvedValue(2);
    await expect(service.assertProfileRoom(tx, ACCOUNT)).rejects.toMatchObject({
      status: 403,
      response: { code: 'LIMIT_REACHED', metric: 'profiles', limit: 2 },
    });
  });

  it('refuses a use over the limit and names the time of the next one', async () => {
    await spend();
    jest.setSystemTime(new Date('2026-12-20T10:00:00.000Z'));
    await spend();

    await expect(spend()).rejects.toMatchObject({
      status: 403,
      response: {
        code: 'LIMIT_REACHED',
        metric: 'parses',
        limit: 2,
        availableAt: WEEK_LATER.toISOString(),
      },
    });
    expect(usageCounter.row()).toMatchObject({ periodStart: NOW, value: 2 });
  });

  it('starts a new period with the first use after the old one', async () => {
    await spend();
    await spend();

    jest.setSystemTime(WEEK_LATER.getTime() - 1);
    await expect(spend()).rejects.toThrow();

    jest.setSystemTime(WEEK_LATER);
    await spend();
    expect(usageCounter.row()).toMatchObject({
      periodStart: WEEK_LATER,
      value: 1,
    });
  });

  it('does not count the uses of a day for a month when the plan changes', async () => {
    const daily = { ...limits, parses: { limit: 2, days: 1 } };
    havePlan(daily);
    await spend();
    await spend();
    await expect(spend()).rejects.toThrow();

    havePlan(limits);
    await expect(service.allowance(ACCOUNT, 'parses')).resolves.toMatchObject({
      remaining: 2,
    });
    await spend();
    expect(usageCounter.row()).toMatchObject({ value: 1, days: 7 });
  });

  it('counts the uses under the limits id, under its own lock', async () => {
    const use = await spend();

    expect(use).toEqual({
      limitsId: 'user-1',
      metric: 'parses',
      periodStart: NOW,
    });
    expect(usageCounter.row()).toMatchObject({ userId: 'user-1', value: 1 });
    const [[, ...values]] = $executeRaw.mock.calls as unknown[][];
    expect(values).toEqual(['limits:user-1']);
  });

  it('counts uses of the whole service apart from every user, and only up to its limit', async () => {
    const flow = { limit: 2, days: 1 };
    const spendShared = () =>
      service.spendServiceWide(tx, 'parseAttempts', flow);

    await expect(spendShared()).resolves.toEqual({});
    await expect(spendShared()).resolves.toEqual({});
    await expect(spendShared()).resolves.toEqual({
      refusedUntil: new Date('2026-12-18T10:00:00.000Z'),
    });
    expect(usageCounter.row()).toMatchObject({
      userId: SERVICE_LIMITS_ID,
      metric: 'parseAttempts',
      value: 2,
    });
    const values = ($executeRaw.mock.calls as unknown[][]).map(
      ([, ...rest]) => rest,
    );
    expect(values).toContainEqual([`limits:${SERVICE_LIMITS_ID}`]);

    jest.setSystemTime(new Date('2026-12-18T10:00:00.000Z'));
    await expect(spendShared()).resolves.toEqual({});
  });

  it('shows what is left of a limit over time', async () => {
    const left = () => service.allowance(ACCOUNT, 'parses');
    const full = { limit: 2, days: 7, remaining: 2 };
    await expect(left()).resolves.toEqual(full);

    await spend();
    await expect(left()).resolves.toEqual({
      ...full,
      remaining: 1,
      renewsAt: WEEK_LATER,
    });

    await spend();
    await expect(left()).resolves.toEqual({
      ...full,
      remaining: 0,
      renewsAt: WEEK_LATER,
      availableAt: WEEK_LATER,
    });

    jest.setSystemTime(WEEK_LATER);
    await expect(left()).resolves.toEqual(full);
  });

  it('tells a refusal in advance without counting a use', async () => {
    const refusal = () =>
      service.refusalOf(ACCOUNT, ['profiles', 'parses', 'parseAttempts']);
    profileData.count.mockResolvedValue(1);
    await spend();
    await expect(refusal()).resolves.toBeUndefined();
    expect(usageCounter.row()?.value).toBe(1);

    await spend();
    await expect(refusal()).resolves.toMatchObject({
      code: 'LIMIT_REACHED',
      metric: 'parses',
      limit: 2,
      availableAt: WEEK_LATER.toISOString(),
    });

    profileData.count.mockResolvedValue(2);
    await expect(refusal()).resolves.toMatchObject({
      metric: 'profiles',
      limit: 2,
    });
  });

  it('starts the limits anew after a reset, under the lock of the uses', async () => {
    await spend();
    await spend();
    $executeRaw.mockClear();

    await service.reset(ACCOUNT.limitsId);
    const [[, ...values]] = $executeRaw.mock.calls as unknown[][];
    expect(values).toEqual([expect.arrayContaining(['user-1'])]);
    await expect(service.allowance(ACCOUNT, 'parses')).resolves.toEqual({
      limit: 2,
      days: 7,
      remaining: 2,
    });

    const later = new Date('2026-12-18T10:00:00.000Z');
    jest.setSystemTime(later);
    await spend();
    expect(usageCounter.row()).toMatchObject({ periodStart: later, value: 1 });
  });

  it('gives nothing back for a use made before a reset', async () => {
    const old = await spend();
    await service.reset(ACCOUNT.limitsId);
    jest.setSystemTime(new Date('2026-12-18T10:00:00.000Z'));
    await spend();

    await service.giveBack(tx, old);

    expect(usageCounter.row()?.value).toBe(1);
  });

  it('allows another use for one given back', async () => {
    await spend();
    await service.giveBack(tx, await spend());

    await spend();
    await expect(spend()).rejects.toThrow();
  });

  it('starts the period anew when every use of it was given back', async () => {
    await service.giveBack(tx, await spend());

    const later = new Date('2026-12-23T10:00:00.000Z');
    jest.setSystemTime(later);
    await spend();

    expect(usageCounter.row()).toMatchObject({ periodStart: later, value: 1 });
  });

  it('does not take a use of an earlier period from the current one', async () => {
    const old = await spend();
    jest.setSystemTime(WEEK_LATER);
    await spend();

    await service.giveBack(tx, old);

    expect(usageCounter.row()?.value).toBe(1);
  });
});
