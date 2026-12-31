import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { Entitlements } from '../entitlements/entitlements.service';
import type { PrismaService } from '../prisma.service';
import type { UsersService } from '../users/users.service';
import { ParseQueue, roundsLeft, SERVICE_READS } from './parse-queue';

const USER = 'user-2';
const ACCOUNT = { userId: USER, limitsId: 'user-1' };
const PERIOD = new Date('2026-12-17T10:00:00.000Z');
const PDF = Buffer.from('%PDF-1.7 test');
const RUN = { id: 'job-1', attempts: 1 };

/** The decisions of the queue. Its SQL runs in test/parse-queue.e2e-spec.ts. */
describe('ParseQueue', () => {
  const job = {
    count: jest.fn(),
    create: jest.fn(),
    deleteMany: jest.fn(),
    updateMany: jest.fn(),
    findMany: jest.fn(),
    findUniqueOrThrow: jest.fn(),
  };
  const prisma = {
    job,
    $executeRaw: () => Promise.resolve(0),
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };
  const users = { lockActive: jest.fn() };
  const entitlements = {
    assertProfileRoom: jest.fn(),
    spend: jest.fn(),
    spendServiceWide: jest.fn(),
    giveBack: jest.fn(),
  };
  const queue = new ParseQueue(
    prisma as unknown as PrismaService,
    users as unknown as UsersService,
    entitlements as unknown as Entitlements,
  );

  /** How many jobs the user and the whole queue have. */
  const counts = (mine: number, waiting: number) =>
    job.count.mockResolvedValueOnce(mine).mockResolvedValueOnce(waiting);

  beforeEach(() => {
    jest.resetAllMocks();
    entitlements.spend.mockResolvedValue({
      limitsId: ACCOUNT.limitsId,
      periodStart: PERIOD,
    });
    entitlements.spendServiceWide.mockResolvedValue({});
    job.findUniqueOrThrow.mockResolvedValue({
      createdById: USER,
      limitsId: ACCOUNT.limitsId,
      usePeriodStart: PERIOD,
    });
  });

  describe('add', () => {
    it('counts the reading and remembers its period', async () => {
      counts(0, 0);

      await queue.add(ACCOUNT, 'cv.pdf', PDF);

      expect(users.lockActive).toHaveBeenCalledWith(prisma, USER);
      expect(entitlements.spend.mock.calls).toEqual([
        [prisma, ACCOUNT, 'parses'],
        [prisma, ACCOUNT, 'parseAttempts'],
      ]);
      expect(entitlements.spendServiceWide).toHaveBeenCalledWith(
        prisma,
        'parseAttempts',
        SERVICE_READS,
      );
      expect(job.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            createdById: USER,
            organizationId: null,
            type: 'PARSE',
            fileName: 'cv.pdf',
            file: new Uint8Array(PDF),
            usePeriodStart: PERIOD,
            limitsId: ACCOUNT.limitsId,
          },
        }),
      );
    });

    it('refuses a second file of the user without counting it', async () => {
      counts(1, 1);

      await expect(queue.add(ACCOUNT, 'cv.pdf', PDF)).rejects.toThrow(
        ConflictException,
      );
      expect(entitlements.spend).not.toHaveBeenCalled();
    });

    it('stores nothing when a limit is reached', async () => {
      counts(0, 0);
      entitlements.spend.mockRejectedValue(new ForbiddenException());

      await expect(queue.add(ACCOUNT, 'cv.pdf', PDF)).rejects.toThrow(
        ForbiddenException,
      );
      expect(job.create).not.toHaveBeenCalled();
    });

    it('stores nothing once the service has read its files of the day', async () => {
      counts(0, 0);
      const tomorrow = new Date('2026-12-18T09:00:00.000Z');
      entitlements.spendServiceWide.mockResolvedValue({
        refusedUntil: tomorrow,
      });

      await expect(queue.add(ACCOUNT, 'cv.pdf', PDF)).rejects.toMatchObject({
        status: 503,
        response: {
          code: 'SERVICE_LIMIT_REACHED',
          availableAt: tomorrow.toISOString(),
        },
      });
      expect(job.create).not.toHaveBeenCalled();
    });
  });

  describe('the end of a job', () => {
    const ended = () =>
      (job.updateMany.mock.calls as [{ where: object; data: object }][])[0][0];

    it('removes the file and keeps the draft', async () => {
      job.updateMany.mockResolvedValue({ count: 1 });

      await expect(queue.succeed(RUN, { basics: {} })).resolves.toBe(true);

      expect(ended().where).toMatchObject(RUN);
      expect(ended().data).toMatchObject({
        status: 'DONE',
        result: { basics: {} },
        file: null,
      });
      expect(entitlements.giveBack).not.toHaveBeenCalled();
    });

    it('removes the file and gives a failed reading back', async () => {
      job.updateMany.mockResolvedValue({ count: 1 });

      await queue.fail(RUN, 'UNREADABLE');

      expect(ended().data).toMatchObject({
        status: 'FAILED',
        problem: 'UNREADABLE',
        file: null,
      });
      expect(entitlements.giveBack).toHaveBeenCalledWith(prisma, {
        limitsId: ACCOUNT.limitsId,
        metric: 'parses',
        periodStart: PERIOD,
      });
    });

    it('gives a job of the previous release back to its owner', async () => {
      job.updateMany.mockResolvedValue({ count: 1 });
      job.findUniqueOrThrow.mockResolvedValue({
        createdById: USER,
        limitsId: null,
        usePeriodStart: PERIOD,
      });

      await queue.fail(RUN, 'UNREADABLE');

      expect(entitlements.giveBack).toHaveBeenCalledWith(prisma, {
        limitsId: USER,
        metric: 'parses',
        periodStart: PERIOD,
      });
    });

    it('changes nothing for a run that lost the job', async () => {
      job.updateMany.mockResolvedValue({ count: 0 });

      await expect(queue.fail(RUN, 'FAILED')).resolves.toBe(false);
      expect(entitlements.giveBack).not.toHaveBeenCalled();
    });
  });

  it('counts only the lost jobs it failed itself', async () => {
    job.findMany.mockResolvedValue([RUN, { id: 'job-2', attempts: 2 }]);
    job.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    await expect(queue.cleanUp()).resolves.toBe(1);
    expect(entitlements.giveBack).toHaveBeenCalledTimes(1);
  });
});

describe('roundsLeft', () => {
  const waiting = (files: number, reading = 0) => ({ files, reading });

  it.each([
    ['one file, nobody else', 1, [], 1],
    ['one file after seven people', 1, Array(7).fill(waiting(1)), 1],
    ['one file after eight people', 1, Array(8).fill(waiting(1)), 2],
    ['one file after a company with many', 1, [waiting(50, 6)], 1],
    [
      'one file while companies have all places',
      1,
      [6, 2].map((n) => waiting(50, n)),
      2,
    ],
    ['many files, nobody else: six at a time', 100, [], 17],
    ['many files after another company with as many', 100, [waiting(100)], 25],
    ['many files after a company with more', 100, [waiting(190, 6)], 25],
  ])('%s', (_name, mine, others, rounds) => {
    expect(roundsLeft(mine, others)).toBe(rounds);
  });
});
