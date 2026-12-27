import { Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import { createFakePrisma } from '../../../test/auth/fake-prisma';
import { CleanupService } from './cleanup.service';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const HOUR_MS = 60 * 60 * 1000;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS);

describe('CleanupService', () => {
  let fake: ReturnType<typeof createFakePrisma>['fake'];
  let service: CleanupService;

  beforeEach(() => {
    const created = createFakePrisma();
    fake = created.fake;
    service = new CleanupService(created.prisma);
  });

  afterEach(() => jest.restoreAllMocks());

  it('deletes tokens that expired or were revoked over a day ago', async () => {
    const token = (tokenHash: string, expiresAt: Date, revokedAt?: Date) =>
      fake.refreshToken.create({
        data: { tokenHash, userId: 'user-1', expiresAt, revokedAt },
      });
    await token('active', hoursAgo(-1));
    await token('expired-today', hoursAgo(23));
    await token('expired', hoursAgo(25));
    await token('revoked-today', hoursAgo(-100), hoursAgo(23));
    await token('revoked', hoursAgo(-100), hoursAgo(25));

    await service.deleteStale();

    expect(fake.refreshToken.rows.map((row) => row.tokenHash)).toEqual([
      'active',
      'expired-today',
      'revoked-today',
    ]);
  });

  it('deletes codes that expired over a day ago', async () => {
    for (const hours of [-0.1, 23, 25]) {
      await fake.emailCode.create({
        data: { codeHash: String(hours), expiresAt: hoursAgo(hours) },
      });
    }

    await service.deleteStale();

    expect(fake.emailCode.rows.map((row) => row.codeHash)).toEqual([
      '-0.1',
      '23',
    ]);
  });

  it('deletes emptied feedback of deleted accounts after a day', async () => {
    for (const [id, text, hours] of [
      ['kept', 'A question', 25],
      ['emptied-today', null, 23],
      ['emptied', null, 25],
    ] as const) {
      await fake.feedback.create({
        data: { id, text, createdAt: hoursAgo(hours) },
      });
    }

    await service.deleteStale();

    expect(fake.feedback.rows.map((row) => row.id)).toEqual([
      'kept',
      'emptied-today',
    ]);
  });

  it('deletes requests of companies after a year', async () => {
    for (const [id, days] of [
      ['kept', 364],
      ['old', 366],
    ] as const) {
      await fake.businessRequest.create({
        data: { id, createdAt: hoursAgo(days * 24) },
      });
    }

    await service.deleteStale();

    expect(fake.businessRequest.rows.map((row) => row.id)).toEqual(['kept']);
  });

  it('keeps how many accounts of a day were never confirmed', async () => {
    const day = new Date(
      hoursAgo(24 * 20)
        .toISOString()
        .slice(0, 10),
    );
    const noon = new Date(day.getTime() + 12 * HOUR_MS);
    const add = (email: string, createdAt: Date) =>
      fake.account.create({ data: { email, createdAt } });
    await add('a@example.com', noon);
    await add('b@example.com', noon);
    await add('c@example.com', new Date(day.getTime() + 24 * HOUR_MS));
    await service.deleteStale();
    await add('d@example.com', noon);
    await service.deleteStale();

    expect(
      fake.unconfirmedAccounts.rows.map(({ day, count }) => ({ day, count })),
    ).toEqual([
      { day, count: 3 },
      { day: new Date(day.getTime() + 24 * HOUR_MS), count: 1 },
    ]);
  });

  it('deletes accounts whose email was not confirmed in a week', async () => {
    const user = (email: string, days: number, emailVerified: Date | null) =>
      fake.account.create({
        data: { email, createdAt: hoursAgo(days * 24), emailVerified },
      });
    await user('new', 6.9, null);
    await user('abandoned', 7.1, null);
    await user('confirmed', 300, hoursAgo(1));

    await service.deleteStale();

    expect(fake.account.rows.map((row) => row.email)).toEqual([
      'new',
      'confirmed',
    ]);
  });

  it('keeps deleted accounts and forgets their email after 30 days', async () => {
    const deleted = (id: string, days: number) =>
      fake.account.create({
        data: {
          id,
          email: null,
          emailHash: `hash-${id}`,
          // Deleted accounts were confirmed, but must stay even if not
          emailVerified: null,
          createdAt: hoursAgo(400 * 24),
          deletedAt: hoursAgo(days * 24),
        },
      });
    await deleted('recent', 29.9);
    await deleted('old', 30.1);

    await service.deleteStale();

    expect(
      fake.account.rows.map(({ id, emailHash }) => ({ id, emailHash })),
    ).toEqual([
      { id: 'recent', emailHash: 'hash-recent' },
      { id: 'old', emailHash: null },
    ]);
  });

  it('reports a failure and does not reject', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const failure = new Error('connection refused');
    jest.spyOn(fake.refreshToken, 'deleteMany').mockRejectedValue(failure);

    await expect(service.deleteStale()).resolves.toBeUndefined();
    expect(reportError).toHaveBeenCalledWith(failure, {
      operation: 'delete-stale-tokens',
    });
  });

  it('runs on start and then once a day until shutdown', async () => {
    jest.useFakeTimers();
    try {
      const addExpired = () =>
        fake.refreshToken.create({ data: { expiresAt: hoursAgo(25) } });
      const left = () => fake.refreshToken.rows.length;

      await addExpired();
      service.onApplicationBootstrap();
      await jest.advanceTimersByTimeAsync(0);
      expect(left()).toBe(0);

      await addExpired();
      await jest.advanceTimersByTimeAsync(24 * HOUR_MS - 1);
      expect(left()).toBe(1);
      await jest.advanceTimersByTimeAsync(1);
      expect(left()).toBe(0);

      service.onModuleDestroy();
      await addExpired();
      await jest.advanceTimersByTimeAsync(48 * HOUR_MS);
      expect(left()).toBe(1);
    } finally {
      jest.useRealTimers();
    }
  });
});
