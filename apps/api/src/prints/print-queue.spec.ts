import {
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import type { Entitlements } from '../entitlements/entitlements.service';
import type { PrismaService } from '../prisma.service';
import type { UsersService } from '../users/users.service';
import { PrintQueue, QUEUE_MAX } from './print-queue';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const ACCOUNT = { userId: 'user-2', limitsId: 'user-1' };
const PERIOD = new Date('2026-12-17T10:00:00.000Z');
const RUN = { id: 'job-1', attempts: 1 };

/** The decisions of the queue. Its SQL runs in test/print-queue.e2e-spec.ts. */
describe('PrintQueue', () => {
  const job = {
    count: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
    findUniqueOrThrow: jest.fn(),
  };
  const prisma = {
    job,
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };
  const users = { lockActive: jest.fn() };
  const entitlements = { spend: jest.fn(), giveBack: jest.fn() };
  const queue = new PrintQueue(
    prisma as unknown as PrismaService,
    users as unknown as UsersService,
    entitlements as unknown as Entitlements,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    job.count.mockResolvedValue(0);
    job.create.mockResolvedValue({ id: 'job-1' });
    job.updateMany.mockResolvedValue({ count: 1 });
    job.findUniqueOrThrow.mockResolvedValue({
      createdById: ACCOUNT.userId,
      limitsId: ACCOUNT.limitsId,
      usePeriodStart: PERIOD,
    });
    entitlements.spend.mockResolvedValue({
      limitsId: ACCOUNT.limitsId,
      periodStart: PERIOD,
    });
  });

  it('counts the print and keeps any text of the request', async () => {
    const request = { data: { basics: { name: 'Zero \0' } } };

    await expect(queue.add(ACCOUNT, request)).resolves.toBe('job-1');

    expect(users.lockActive).toHaveBeenCalledWith(prisma, ACCOUNT.userId);
    expect(entitlements.spend).toHaveBeenCalledWith(prisma, ACCOUNT, 'prints');
    const [[{ data }]] = job.create.mock.calls as [
      [{ data: { file: Uint8Array } }],
    ];
    expect(data).toMatchObject({
      type: 'PRINT',
      createdById: ACCOUNT.userId,
      limitsId: ACCOUNT.limitsId,
      usePeriodStart: PERIOD,
    });
    expect(JSON.parse(Buffer.from(data.file).toString())).toEqual(request);
  });

  it('reports a full queue and does not count the print', async () => {
    job.count.mockResolvedValue(QUEUE_MAX);

    await expect(queue.add(ACCOUNT, {})).rejects.toThrow(
      ServiceUnavailableException,
    );

    expect(entitlements.spend).not.toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it('stores nothing when the limit is reached', async () => {
    entitlements.spend.mockRejectedValue(new ForbiddenException());

    await expect(queue.add(ACCOUNT, {})).rejects.toThrow(ForbiddenException);

    expect(job.create).not.toHaveBeenCalled();
    expect(reportError).not.toHaveBeenCalled();
  });

  it('removes the request once the PDF is there', async () => {
    const pdf = Buffer.from('%PDF-');

    await queue.succeed(RUN, { pdf, disposition: 'attachment' });

    expect(job.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining(RUN) as object,
      data: expect.objectContaining({
        status: 'DONE',
        file: null,
        pdf: new Uint8Array(pdf),
        result: { disposition: 'attachment' },
      }) as object,
    });
    expect(entitlements.giveBack).not.toHaveBeenCalled();
  });

  it('gives a failed print back once', async () => {
    await queue.fail(RUN, 'FAILED');
    expect(entitlements.giveBack).toHaveBeenCalledWith(prisma, {
      limitsId: ACCOUNT.limitsId,
      metric: 'prints',
      periodStart: PERIOD,
    });

    job.updateMany.mockResolvedValue({ count: 0 });
    await expect(queue.abandon('job-1')).resolves.toBe(false);
    expect(entitlements.giveBack).toHaveBeenCalledTimes(1);
  });
});
