import type { PrismaService } from '../prisma.service';
import { ProductStepsService } from './product-steps.service';

const EARLY = new Date('2026-12-02T10:00:00Z');
const LATE = new Date('2026-12-20T10:00:00Z');
const SIGNED_UP = new Date('2026-12-01T10:00:00Z');

/** The queries are tested in test/product-steps.e2e-spec.ts. */
const prisma = {
  siteCount: {
    findFirst: () => Promise.resolve({ day: new Date('2026-12-10') }),
    findMany: () =>
      Promise.resolve([
        {
          day: new Date('2026-12-11'),
          event: 'visit',
          source: 'google',
          count: 3,
        },
      ]),
  },
  profileData: {
    groupBy: () =>
      Promise.resolve([
        { createdById: 'only-profile', _max: { updatedAt: EARLY } },
        { createdById: 'came-back-to-edit', _max: { updatedAt: LATE } },
      ]),
  },
  userPreferences: {
    findMany: () => Promise.resolve([{ userId: 'chose', updatedAt: LATE }]),
  },
  usageCounter: {
    findMany: () =>
      Promise.resolve([
        { userId: 'first-id', metric: 'prints', periodStart: EARLY },
        { userId: 'only-profile', metric: 'parses', periodStart: EARLY },
      ]),
  },
};

describe('ProductStepsService', () => {
  const steps = new ProductStepsService(prisma as unknown as PrismaService);

  const account = (id: string, group: string, more: object = {}) => ({
    id,
    group,
    limitsId: id,
    createdAt: SIGNED_UP,
    deletedAt: null,
    returned: false,
    ...more,
  });

  it('adds the steps of the accounts up by group', async () => {
    const accounts = [
      account('only-profile', 'a'),
      account('came-back-to-edit', 'a'),
      account('nothing', 'a'),
      account('chose', 'b'),
      account('seen-by-auth', 'b', { returned: true }),
      // Two accounts of one email: the PDF was made with the first
      account('first-id', 'b', { deletedAt: new Date('2026-12-03T10:00:00Z') }),
      account('again', 'b', {
        limitsId: 'first-id',
        createdAt: new Date('2026-12-05T10:00:00Z'),
      }),
    ];
    expect(await steps.ofAccounts(accounts)).toEqual([
      { group: 'a', profiles: 2, imports: 1, prints: 0, returned: 1 },
      { group: 'b', profiles: 0, imports: 0, prints: 1, returned: 2 },
    ]);
  });

  it('tells the totals of the site and since when there are any', async () => {
    expect(await steps.siteCounts('2026-12-01')).toEqual({
      since: '2026-12-10',
      counts: [
        { day: '2026-12-11', event: 'visit', source: 'google', count: 3 },
      ],
    });
  });
});
