import { generateKeyPairSync } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { FREE_PLAN } from '../src/entitlements/plans';
import { PrismaService } from '../src/prisma.service';
import {
  ATTEMPTS_MAX,
  ParseQueue,
  CONCURRENT_READS,
  OWNER_READS,
  RESULT_KEPT_MS,
} from '../src/resume-import/parse-queue';
import { ParseWorker } from '../src/resume-import/parse-worker';
import {
  ModelBusyError,
  ResumeExtractor,
  ResumeFileError,
} from '../src/resume-import/resume-extractor';
import { deleteUserData } from './delete-user-data';

const URL = '/api/resume-import';
const PDF = Buffer.from('%PDF-1.7 test');
const PAST = new Date(Date.now() - 60_000);
const LIMIT = FREE_PLAN.parses.limit;

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

type Status = {
  remaining: number;
  job?: { id: string; status: string; secondsLeft?: number; problem?: string };
};

/**
 * The queue against a real Postgres, with two applications that stand for the
 * two containers of a deploy. Deletes every job of the database it runs on.
 */
describe('the queue of resume files (e2e)', () => {
  const extractor = { enabled: true, read: jest.fn() };
  const apps: INestApplication<App>[] = [];
  let prisma: PrismaService;
  let queue: ParseQueue;
  let users = 0;
  let log: jest.SpyInstance;

  const createApp = async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ResumeExtractor)
      .useValue(extractor)
      .compile();
    const app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    ) as INestApplication<App>;
    await app.init();
    apps.push(app);
    return app;
  };

  const newUser = () => `e2e-${process.pid}-${Date.now()}-${++users}`;
  const as = (userId: string) => {
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const server = () => request(apps[0].getHttpServer());
    const auth = ['Authorization', `Bearer ${token}`] as const;
    return {
      upload: () =>
        server()
          .post(URL)
          .set(...auth)
          .attach('file', PDF, 'cv.pdf'),
      status: async () =>
        (
          await server()
            .get(URL)
            .set(...auth)
            .expect(200)
        ).body as Status,
      draft: (id: string) =>
        server()
          .get(`${URL}/${id}`)
          .set(...auth),
      dismiss: (id: string) =>
        server()
          .delete(`${URL}/${id}`)
          .set(...auth),
    };
  };
  const until = async (done: () => Promise<boolean>) => {
    const end = Date.now() + 10_000;
    while (!(await done())) {
      if (Date.now() > end) throw new Error('It took too long');
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  };

  beforeAll(() => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
  });

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    extractor.read.mockReset().mockResolvedValue({ basics: { name: 'Jane' } });
    const app = await createApp();
    prisma = app.get(PrismaService);
    queue = app.get(ParseQueue);
    await prisma.job.deleteMany();
  });

  afterEach(async () => {
    await Promise.all(apps.splice(0).map((app) => app.close()));
    log.mockRestore();
  });

  it('takes 20 files at once and two containers read each of them once', async () => {
    let reading = 0;
    let most = 0;
    // Nothing is read to the end before both containers are at work, however slow the machine
    let bothWork = () => {};
    const atWork = new Promise<void>((resolve) => (bothWork = resolve));
    extractor.read.mockImplementation(async () => {
      most = Math.max(most, ++reading);
      if (reading > CONCURRENT_READS) bothWork();
      await atWork;
      await new Promise((resolve) => setTimeout(resolve, 50));
      reading -= 1;
      return { basics: { name: 'Jane' } };
    });
    const people = Array.from({ length: 20 }, () => as(newUser()));

    const answers = await Promise.all(people.map((person) => person.upload()));
    expect(answers.map(({ status }) => status)).toEqual(Array(20).fill(202));
    const waits = await Promise.all(people.map((person) => person.status()));
    // `CONCURRENT_READS` at a time, 20 seconds each
    expect(
      waits.map(({ job }) => job?.secondsLeft).sort((a, b) => a! - b!),
    ).toEqual(
      Array.from(
        { length: 20 },
        (_, i) => 20 * (Math.floor(i / CONCURRENT_READS) + 1),
      ),
    );

    await createApp();
    apps.forEach((app) => app.get(ParseWorker).start());
    await until(
      async () =>
        (await prisma.job.count({ where: { status: 'DONE' } })) === 20,
    );

    expect(extractor.read).toHaveBeenCalledTimes(20);
    expect(most).toBeGreaterThan(CONCURRENT_READS);
    expect(most).toBeLessThanOrEqual(2 * CONCURRENT_READS);
    expect(await prisma.job.count({ where: { file: { not: null } } })).toBe(0);
  });

  it('keeps the draft for its owner until it is dismissed', async () => {
    const person = as(newUser());
    await person.upload().expect(202);
    await person.upload().expect(409);
    await apps[0].get(ParseWorker).runNext();

    const { job, remaining } = await person.status();
    expect(job).toMatchObject({ status: 'DONE' });
    expect(remaining).toBe(LIMIT - 1);
    const { body } = await person.draft(job!.id).expect(200);
    expect(body).toEqual({
      fileName: 'cv.pdf',
      content: { basics: { name: 'Jane' } },
    });
    const stranger = as(newUser());
    await stranger.draft(job!.id).expect(404);
    await stranger.dismiss(job!.id).expect(404);

    await person.dismiss(job!.id).expect(204);
    expect((await person.status()).job).toBeUndefined();
  });

  it('refuses a file over the limit of the plan, not of the attempts', async () => {
    const person = as(newUser());
    for (let i = 0; i < LIMIT; i += 1) {
      await person.upload().expect(202);
      await apps[0].get(ParseWorker).runNext();
      const { job } = await person.status();
      await person.dismiss(job!.id).expect(204);
    }

    // Both are used up now; the workplace offers the paid plans for this one
    const { body } = await person.upload().expect(403);
    expect(body).toMatchObject({ metric: 'parses', limit: LIMIT });
    expect((await person.status()).remaining).toBe(0);
  });

  it('gives a failed reading back, but only three times a day', async () => {
    extractor.read.mockRejectedValue(new ResumeFileError('NOT_A_RESUME'));
    const person = as(newUser());

    for (let i = 0; i < 3; i += 1) {
      await person.upload().expect(202);
      await apps[0].get(ParseWorker).runNext();
      expect(await person.status()).toMatchObject({
        remaining: LIMIT,
        job: { status: 'FAILED', problem: 'NOT_A_RESUME' },
      });
    }

    const { body } = await person.upload().expect(403);
    expect(body).toMatchObject({ metric: 'parseAttempts' });
  });

  it('waits before it reads a file again after the model failed', async () => {
    extractor.read.mockRejectedValue(new Error('overloaded'));
    const person = as(newUser());
    await person.upload().expect(202);
    const worker = apps[0].get(ParseWorker);

    await expect(worker.runNext()).resolves.toBe(true);
    await expect(worker.runNext()).resolves.toBe(false);
    await prisma.job.updateMany({ data: { lockedUntil: PAST } });
    await expect(worker.runNext()).resolves.toBe(true);

    expect(await person.status()).toMatchObject({
      remaining: LIMIT,
      job: { status: 'FAILED', problem: 'FAILED' },
    });
  });

  it('loses no attempt while the model is busy', async () => {
    extractor.read.mockRejectedValue(new ModelBusyError(5_000));
    const person = as(newUser());
    await person.upload().expect(202);
    const worker = apps[0].get(ParseWorker);

    for (let i = 0; i <= ATTEMPTS_MAX; i += 1) {
      await expect(worker.runNext()).resolves.toBe(true);
      await expect(worker.runNext()).resolves.toBe(false);
      await prisma.job.updateMany({ data: { lockedUntil: PAST } });
    }
    expect((await person.status()).job?.status).toBe('QUEUED');

    extractor.read.mockResolvedValue({ basics: { name: 'Jane' } });
    await worker.runNext();
    expect((await person.status()).job?.status).toBe('DONE');
  });

  describe('taking turns', () => {
    /** Files that wait, of a company when it is named. */
    const wait = async (owner: string, files: number, company = false) => {
      await prisma.user.createMany({
        data: [{ id: owner }],
        skipDuplicates: true,
      });
      if (company) {
        await prisma.organization.create({
          data: { id: owner, name: owner, limitsId: owner },
        });
      }
      for (let i = 0; i < files; i += 1) {
        await prisma.job.create({
          data: {
            type: 'PARSE',
            fileName: `${owner} ${i + 1}`,
            file: PDF,
            usePeriodStart: new Date(),
            createdById: owner,
            ...(company && { organizationId: owner }),
          },
        });
      }
    };
    const nameOf = async (run: Awaited<ReturnType<typeof queue.claim>>) =>
      (await prisma.job.findUniqueOrThrow({ where: { id: run!.id } })).fileName;

    it('reads no more than `OWNER_READS` files of a company at once, whatever waits', async () => {
      const company = newUser();
      await wait(company, OWNER_READS + 1, true);

      const taken = await Promise.all(
        Array.from({ length: OWNER_READS + 1 }, () => queue.claim()),
      );
      expect(taken.filter(Boolean)).toHaveLength(OWNER_READS);

      const person = newUser();
      await wait(person, 1);
      expect(await nameOf(await queue.claim())).toBe(`${person} 1`);
      await expect(queue.claim()).resolves.toBeUndefined();

      await queue.succeed(taken.find(Boolean)!, {});
      expect(await nameOf(await queue.claim())).toBe(
        `${company} ${OWNER_READS + 1}`,
      );
    });

    it('serves who was served longest ago, not who came first', async () => {
      const [first, second, person] = [newUser(), newUser(), newUser()];
      await wait(first, 3, true);
      await wait(second, 2, true);
      await wait(person, 1);

      const order: string[] = [];
      for (let i = 0; i < 6; i += 1) {
        const run = await queue.claim();
        order.push(await nameOf(run));
        await queue.succeed(run!, {});
      }

      expect(order).toEqual([
        `${first} 1`,
        `${second} 1`,
        `${person} 1`,
        `${first} 2`,
        `${second} 2`,
        `${first} 3`,
      ]);
    });

    it('gives a company its turn while new people keep coming', async () => {
      const company = newUser();
      await wait(company, 2, true);
      await queue.succeed((await queue.claim())!, {});

      const [person, late] = [newUser(), newUser()];
      await wait(person, 1);
      await wait(late, 1);

      const order: string[] = [];
      for (let i = 0; i < 3; i += 1)
        order.push(await nameOf(await queue.claim()));
      expect(order).toEqual([`${company} 2`, `${person} 1`, `${late} 1`]);
    });

    it('does not count the whole line of a company to the wait of a person', async () => {
      await wait(newUser(), 30, true);
      const person = as(newUser());

      await person.upload().expect(202);

      // One round of 20 seconds: a place is free beside the company
      expect((await person.status()).job?.secondsLeft).toBe(20);
    });

    it('keeps the files of a company out of the import of the one who sent them', async () => {
      const userId = newUser();
      await wait(userId, 1, true);
      const run = await queue.claim();
      await queue.succeed(run!, { basics: { name: 'Jane' } });

      const sender = as(userId);
      expect((await sender.status()).job).toBeUndefined();
      await sender.draft(run!.id).expect(404);
      await sender.dismiss(run!.id).expect(404);
      await sender.upload().expect(202);

      // They are of the company, so they stay when the sender leaves
      await deleteUserData(apps[0], userId);
      expect(await prisma.job.findMany({ select: { id: true } })).toEqual([
        { id: run!.id },
      ]);
      await prisma.organization.delete({ where: { id: userId } });
      expect(await prisma.job.count()).toBe(0);
    });
  });

  it('hands the file of a dead worker to another one', async () => {
    const person = as(newUser());
    await person.upload().expect(202);

    const dead = await queue.claim();
    expect(dead).toMatchObject({ attempts: 1 });
    await expect(queue.claim()).resolves.toBeUndefined();

    await prisma.job.updateMany({ data: { lockedUntil: PAST } });
    const next = await queue.claim();
    expect(next).toMatchObject({ id: dead!.id, attempts: 2 });
    expect(Buffer.from(next!.file)).toEqual(PDF);

    // The first one was only slow: its late answer must not count
    await expect(queue.succeed(dead!, { late: true })).resolves.toBe(false);
    await expect(queue.fail(dead!, 'FAILED')).resolves.toBe(false);
    await expect(queue.succeed(next!, { late: false })).resolves.toBe(true);
    expect((await person.status()).remaining).toBe(LIMIT - 1);
  });

  it('gives up a file whose workers all died', async () => {
    const person = as(newUser());
    await person.upload().expect(202);
    for (let i = 0; i < ATTEMPTS_MAX; i += 1) {
      await queue.claim();
      await expect(queue.cleanUp()).resolves.toBe(0);
      await prisma.job.updateMany({ data: { lockedUntil: PAST } });
    }
    await expect(queue.claim()).resolves.toBeUndefined();

    // Two containers clean up at the same time: the reading returns once
    const failed = await Promise.all([queue.cleanUp(), queue.cleanUp()]);

    expect(failed.sort()).toEqual([0, 1]);
    expect(await person.status()).toMatchObject({
      remaining: LIMIT,
      job: { status: 'FAILED', problem: 'FAILED' },
    });
  });

  it('deletes a draft nobody came for', async () => {
    await as(newUser()).upload().expect(202);
    await apps[0].get(ParseWorker).runNext();
    await queue.cleanUp();
    expect(await prisma.job.count()).toBe(1);

    await prisma.job.updateMany({
      data: { finishedAt: new Date(Date.now() - RESULT_KEPT_MS - 1000) },
    });
    await queue.cleanUp();

    expect(await prisma.job.count()).toBe(0);
  });

  it('stores nothing for an account deleted during the reading', async () => {
    const userId = newUser();
    await as(userId).upload().expect(202);
    const run = await queue.claim();

    await deleteUserData(apps[0], userId);

    await expect(queue.succeed(run!, {})).resolves.toBe(false);
    expect(await prisma.job.count()).toBe(0);
  });

  it('finishes the file it reads before the container stops', async () => {
    await as(newUser()).upload().expect(202);
    let finish = () => {};
    extractor.read.mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve({ basics: { name: 'Jane' } });
      }),
    );
    const old = await createApp();
    old.get(ParseWorker).start();
    await until(() => Promise.resolve(extractor.read.mock.calls.length === 1));

    const closed = old.close();
    finish();
    await closed;
    apps.pop();

    expect(await prisma.job.count({ where: { status: 'DONE' } })).toBe(1);
  });
});
