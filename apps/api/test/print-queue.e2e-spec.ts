import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { Entitlements } from '../src/entitlements/entitlements.service';
import { FREE_PLAN } from '../src/entitlements/plans';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import {
  ATTEMPTS_MAX,
  PDF_KEPT_MS,
  PrintQueue,
} from '../src/prints/print-queue';
import { CONCURRENT_PRINTS, PrintWorker } from '../src/prints/print-worker';
import { RendererClient } from '../src/prints/renderer-client';
import { ParseQueue } from '../src/resume-import/parse-queue';
import { UsersModule } from '../src/users/users.module';
import { UsersService } from '../src/users/users.service';

const PAST = new Date(Date.now() - 60_000);
const LIMIT = FREE_PLAN.prints.limit;
const PRINTED = { pdf: Buffer.from('%PDF-1.7'), disposition: 'attachment' };

/**
 * The queue of prints against a real Postgres, with two modules that stand
 * for the two containers of a deploy. Deletes every job of the database.
 */
describe('the queue of prints (e2e)', () => {
  const renderer = { print: jest.fn() };
  const createContainer = async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, EntitlementsModule, UsersModule],
      providers: [
        PrintQueue,
        PrintWorker,
        ParseQueue,
        { provide: RendererClient, useValue: renderer },
      ],
    }).compile();
    await moduleRef.init();
    return moduleRef;
  };
  const containers: Awaited<ReturnType<typeof createContainer>>[] = [];
  let prisma: PrismaService;
  let queue: PrintQueue;
  let users = 0;
  let log: jest.SpyInstance;

  const newAccount = () => {
    const userId = `e2e-print-${process.pid}-${Date.now()}-${++users}`;
    return { userId, limitsId: userId };
  };
  const left = async (account: ReturnType<typeof newAccount>) =>
    (await containers[0].get(Entitlements).allowance(account, 'prints'))
      .remaining;
  const expireLeases = () =>
    prisma.job.updateMany({ data: { lockedUntil: PAST } });

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    renderer.print.mockReset().mockResolvedValue(PRINTED);
    containers.push(await createContainer(), await createContainer());
    prisma = containers[0].get(PrismaService);
    queue = containers[0].get(PrintQueue);
    await prisma.job.deleteMany();
  });

  afterEach(async () => {
    await Promise.all(containers.splice(0).map((each) => each.close()));
    log.mockRestore();
  });

  it('prints every document once in two containers, one of a user at a time', async () => {
    const running = new Map<string, number>();
    let now = 0;
    let most = 0;
    let mostOfOne = 0;
    renderer.print.mockImplementation(async (request: Uint8Array) => {
      const { user } = JSON.parse(Buffer.from(request).toString()) as {
        user: string;
      };
      running.set(user, (running.get(user) ?? 0) + 1);
      most = Math.max(most, ++now);
      mostOfOne = Math.max(mostOfOne, running.get(user)!);
      await new Promise((resolve) => setTimeout(resolve, 30));
      running.set(user, running.get(user)! - 1);
      now -= 1;
      return PRINTED;
    });
    const accounts = Array.from({ length: 6 }, newAccount);
    await Promise.all(
      accounts.flatMap((account) =>
        Array.from({ length: 4 }, () =>
          queue.add(account, { user: account.userId }),
        ),
      ),
    );

    containers.forEach((each) => each.get(PrintWorker).start());
    const end = Date.now() + 15_000;
    while ((await prisma.job.count({ where: { status: 'DONE' } })) < 24) {
      if (Date.now() > end) throw new Error('It took too long');
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    expect(renderer.print).toHaveBeenCalledTimes(24);
    expect(mostOfOne).toBe(1);
    expect(most).toBeLessThanOrEqual(2 * CONCURRENT_PRINTS);
    expect(await prisma.job.count({ where: { file: { not: null } } })).toBe(0);
  }, 30_000);

  it('does not hold a user up with the many prints of another', async () => {
    const many = newAccount();
    const one = newAccount();
    const first = await queue.add(many, {});
    await queue.add(many, {});
    const single = await queue.add(one, {});
    await expect(queue.find(one.userId, single)).resolves.toMatchObject({
      status: 'QUEUED',
      position: 3,
    });

    // Claimed at the same moment, by both containers
    const claimed = await Promise.all(
      containers.map((each) => each.get(PrintQueue).claim()),
    );

    expect(claimed.map((job) => job?.id).sort()).toEqual(
      [first, single].sort(),
    );
    await expect(queue.claim()).resolves.toBeUndefined();
  });

  it('gives the PDF to its owner only and forgets it after an hour', async () => {
    const account = newAccount();
    const id = await queue.add(account, {});
    await containers[0].get(PrintWorker).runNext();

    await expect(queue.pdf(account.userId, id)).resolves.toEqual(PRINTED);
    await expect(queue.pdf('stranger', id)).resolves.toBeUndefined();
    await expect(queue.find('stranger', id)).resolves.toBeUndefined();
    expect(await left(account)).toBe(LIMIT - 1);

    await queue.cleanUp();
    expect(await prisma.job.count()).toBe(1);
    await prisma.job.updateMany({
      data: { finishedAt: new Date(Date.now() - PDF_KEPT_MS - 1000) },
    });
    await queue.cleanUp();
    expect(await prisma.job.count()).toBe(0);
  });

  it('hands the print of a dead worker to another one, then gives it up', async () => {
    const account = newAccount();
    const id = await queue.add(account, {});
    const dead = await queue.claim();
    await expect(queue.claim()).resolves.toBeUndefined();
    await expireLeases();
    const next = await queue.claim();
    expect(next).toMatchObject({ id, attempts: ATTEMPTS_MAX });
    await expect(queue.succeed(dead!, PRINTED)).resolves.toBe(false);

    await expireLeases();
    await expect(queue.claim()).resolves.toBeUndefined();
    const failed = await Promise.all(
      containers.map((each) => each.get(PrintQueue).cleanUp()),
    );

    expect(failed.sort()).toEqual([0, 1]);
    expect(await left(account)).toBe(LIMIT);
    await expect(queue.find(account.userId, id)).resolves.toMatchObject({
      status: 'FAILED',
      problem: 'FAILED',
    });
  });

  it('refuses a print over the limit and stores nothing', async () => {
    const account = newAccount();
    for (let i = 0; i < LIMIT; i += 1) await queue.add(account, {});
    await expect(queue.add(account, {})).rejects.toMatchObject({
      status: 403,
    });
    expect(await prisma.job.count()).toBe(LIMIT);
  });

  it('keeps the prints apart from the files to read', async () => {
    const id = await queue.add(newAccount(), {});
    const files = containers[0].get(ParseQueue);
    await expect(files.claim()).resolves.toBeUndefined();
    await expireLeases();
    await files.cleanUp();
    await expect(queue.claim()).resolves.toMatchObject({ id });
  });

  it('stores no PDF for an account deleted during the print', async () => {
    const account = newAccount();
    await queue.add(account, {});
    const run = await queue.claim();
    await containers[0].get(UsersService).deleteUserData(account.userId);
    await expect(queue.succeed(run!, PRINTED)).resolves.toBe(false);
    expect(await prisma.job.count()).toBe(0);
  });
});
