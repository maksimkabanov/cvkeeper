import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { Entitlements } from '../src/entitlements/entitlements.service';
import { FREE_PLAN } from '../src/entitlements/plans';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import {
  ATTEMPTS_MAX,
  CONCURRENT_PRINTS,
  PDF_KEPT_MS,
  PrintQueue,
  USER_PRINTS_MAX,
} from '../src/prints/print-queue';
import { PrintWorker } from '../src/prints/print-worker';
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
  /** A resume that no other print has. */
  let resumes = 0;
  const another = () => ({ resume: ++resumes });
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
        Array.from({ length: 4 }, (_, number) =>
          queue.add(account, { user: account.userId, number }),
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
    const first = await queue.add(many, another());
    await queue.add(many, another());
    const single = await queue.add(one, {});

    // Claimed at the same moment, by both containers
    const claimed = await Promise.all(
      containers.map((each) => each.get(PrintQueue).claim()),
    );

    expect(claimed.map((job) => job?.id).sort()).toEqual(
      [first, single].sort(),
    );
    await expect(queue.claim()).resolves.toBeUndefined();
  });

  it('gives the PDF to its owner only and forgets it after a week', async () => {
    const account = newAccount();
    const id = await queue.add(account, another());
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
    const id = await queue.add(account, another());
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
    for (let i = 0; i < LIMIT; i += 1) {
      await queue.add(account, another());
      await prisma.job.updateMany({ data: { status: 'DONE' } });
    }
    await expect(queue.add(account, another())).rejects.toMatchObject({
      status: 403,
    });
    expect(await prisma.job.count()).toBe(LIMIT);
  });

  it('lets each user have a few prints at a time', async () => {
    const account = newAccount();
    const added = await Promise.allSettled(
      Array.from({ length: USER_PRINTS_MAX + 1 }, () =>
        queue.add(account, another()),
      ),
    );
    expect(added.filter(({ status }) => status === 'rejected')).toMatchObject([
      { reason: { status: 429 } },
    ]);
    expect(await left(account)).toBe(LIMIT - USER_PRINTS_MAX);
    await expect(queue.add(newAccount(), {})).resolves.toEqual(
      expect.any(String),
    );
  });

  describe('of the same resume again', () => {
    const RESUME = {
      templateId: 'classic',
      data: { basics: { name: 'Jane' } },
    };
    const worker = () => containers[0].get(PrintWorker);

    it('gives the PDF that is there, also when the limit is used up', async () => {
      const account = newAccount();
      const id = await queue.add(account, RESUME);
      await worker().runNext();
      for (let i = 1; i < LIMIT; i += 1) {
        await queue.add(account, another());
        await worker().runNext();
      }
      expect(await left(account)).toBe(0);

      const { data, templateId } = RESUME;
      await expect(queue.add(account, { data, templateId })).resolves.toBe(id);

      await expect(queue.pdf(account.userId, id)).resolves.toEqual(PRINTED);
      await expect(queue.add(account, another())).rejects.toMatchObject({
        status: 403,
      });
    });

    it('tells whether it is free, and counts nothing for that', async () => {
      const account = newAccount();
      const free = (userId: string) => queue.isReady(userId, RESUME);
      expect(await free(account.userId)).toBe(false);
      await queue.add(account, RESUME);
      await worker().runNext();
      expect(await free(account.userId)).toBe(true);
      expect(await free('stranger')).toBe(false);
      expect(await left(account)).toBe(LIMIT - 1);
    });

    it('counts two clicks at once as one print', async () => {
      const account = newAccount();
      const ids = await Promise.all(
        containers.map((each) => each.get(PrintQueue).add(account, RESUME)),
      );
      expect(ids[0]).toBe(ids[1]);
      expect(await left(account)).toBe(LIMIT - 1);
    });

    it('is a print of its own for another user', async () => {
      const first = await queue.add(newAccount(), RESUME);
      const other = newAccount();
      await expect(queue.add(other, RESUME)).resolves.not.toBe(first);
      expect(await left(other)).toBe(LIMIT - 1);
    });

    it('prints it anew after a failure', async () => {
      const account = newAccount();
      const id = await queue.add(account, RESUME);
      await queue.fail((await queue.claim())!, 'FAILED');
      await expect(queue.add(account, RESUME)).resolves.not.toBe(id);
      expect(await left(account)).toBe(LIMIT - 1);
    });

    it('prints it anew when the PDF is about to be deleted', async () => {
      const account = newAccount();
      const id = await queue.add(account, RESUME);
      await worker().runNext();
      await prisma.job.updateMany({
        data: { finishedAt: new Date(Date.now() - PDF_KEPT_MS + 30 * 60_000) },
      });
      await expect(queue.add(account, RESUME)).resolves.not.toBe(id);
    });
  });

  describe('when the user has closed the page', () => {
    const passAway = () =>
      prisma.job.updateMany({
        where: { keptUntil: { not: null } },
        data: { keptUntil: PAST },
      });
    const cancel = () =>
      Promise.all(
        containers.map((each) => each.get(PrintQueue).cancelAbandoned()),
      );

    it('gives a waiting print back once and does not print it', async () => {
      const account = newAccount();
      const id = await queue.add(account, another());
      await cancel();
      await expect(queue.find(account.userId, id)).resolves.toMatchObject({
        status: 'QUEUED',
      });

      await passAway();
      await cancel();

      await expect(queue.find(account.userId, id)).resolves.toMatchObject({
        status: 'FAILED',
      });
      expect(await left(account)).toBe(LIMIT);
      await expect(queue.claim()).resolves.toBeUndefined();
    });

    it('keeps the print of a user who is back in time', async () => {
      const account = newAccount();
      const id = await queue.add(account, another());
      await passAway();
      await queue.keep('stranger', id);
      await queue.keep(account.userId, id);
      await cancel();
      await expect(queue.claim()).resolves.toMatchObject({ id });
    });

    it('keeps a print that fails once while the user waits', async () => {
      const account = newAccount();
      const id = await queue.add(account, another());
      const run = await queue.claim();
      await passAway();
      await queue.keep(account.userId, id);
      await queue.retry(run!);
      await cancel();
      await expireLeases();
      await expect(queue.claim()).resolves.toMatchObject({ id, attempts: 2 });
    });

    it('does not count the prints the user has left', async () => {
      const account = newAccount();
      for (let i = 0; i < USER_PRINTS_MAX; i += 1)
        await queue.add(account, another());
      await passAway();
      await queue.add(account, another());
      expect(await left(account)).toBe(LIMIT - 1);
    });

    it('ends a running print normally', async () => {
      const account = newAccount();
      const id = await queue.add(account, another());
      const run = await queue.claim();
      await passAway();
      await cancel();
      await expect(queue.succeed(run!, PRINTED)).resolves.toBe(true);
      await expect(queue.pdf(account.userId, id)).resolves.toEqual(PRINTED);
    });

    it('leaves a print of the previous release alone', async () => {
      const account = newAccount();
      const id = await queue.add(account, another());
      await prisma.job.updateMany({ data: { keptUntil: null } });
      await queue.keep(account.userId, id);
      await cancel();
      await expect(prisma.job.findFirst()).resolves.toMatchObject({
        status: 'QUEUED',
        keptUntil: null,
      });
    });
  });

  it('tells a longer time to those who are later', async () => {
    const many = newAccount();
    const one = newAccount();
    const times: number[] = [];
    // Each print takes ten seconds
    for (let i = 0; i < 100; i += 1) queue.tookMs(10_000);
    const secondsOf = async (account: typeof many) => {
      const id = await queue.add(account, another());
      return (await queue.secondsLeft(account.userId, id))!;
    };
    for (let i = 0; i < 3; i += 1) times.push(await secondsOf(many));
    // Those of one user go one after another, others go beside them
    expect(times).toEqual([10, 20, 30]);
    expect(await secondsOf(one)).toBe(25);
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
    await queue.add(account, another());
    const run = await queue.claim();
    await containers[0].get(UsersService).deleteUserData(account.userId);
    await expect(queue.succeed(run!, PRINTED)).resolves.toBe(false);
    expect(await prisma.job.count()).toBe(0);
  });
});
