import { generateKeyPairSync } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import {
  Entitlements,
  SERVICE_LIMITS_ID,
} from '../src/entitlements/entitlements.service';
import { FREE_PLAN } from '../src/entitlements/plans';
import { UnpaidModelError } from '../src/language-model/unpaid';
import { PrismaService } from '../src/prisma.service';
import type { TailoringStatusDto } from '../src/tailoring/dto/tailoring.dto';
import { ResumeTailor, TailoringError } from '../src/tailoring/resume-tailor';
import {
  RESULT_KEPT_MS,
  SERVICE_TAILORINGS,
  TailorQueue,
} from '../src/tailoring/tailor-queue';
import { TailorWorker } from '../src/tailoring/tailor-worker';
import { UsersService } from '../src/users/users.service';

const URL = '/api/tailorings';
const PAST = new Date(Date.now() - 60_000);
const LIMIT = FREE_PLAN.aiActions.limit;
const CONTENT = {
  basics: { name: 'Jane Doe', email: 'jane@example.com', label: 'Developer' },
};
const TAILORING = {
  vacancy: { title: 'Engineer', company: '', language: 'en', requirements: [] },
  edits: [],
  notes: ['A NUL \0 the database refuses'],
};

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres. Deletes every job of the database it runs on. */
describe('the queue of vacancies (e2e)', () => {
  const tailor = { enabled: true, tailor: jest.fn() };
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let queue: TailorQueue;
  let worker: TailorWorker;
  let users = 0;
  let log: jest.SpyInstance;

  /** A new user with a saved profile. */
  const newPerson = async () => {
    const userId = `e2e-tailor-${process.pid}-${Date.now()}-${++users}`;
    await prisma.user.create({ data: { id: userId } });
    const addProfile = () =>
      prisma.profileData.create({
        data: { title: 'CV', content: CONTENT, createdById: userId },
      });
    const profile = await addProfile();
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: 'get' | 'post' | 'delete', path = '') =>
      request(app.getHttpServer())
        [method](URL + path)
        .set('Authorization', `Bearer ${token}`);
    return {
      userId,
      profile,
      addProfile,
      ask: ({ id, updatedAt } = profile) =>
        send('post').send({
          profileId: id,
          updatedAt: updatedAt.toISOString(),
          vacancy: 'Backend developer',
          wishes: '',
          language: 'en',
        }),
      status: async (profileId = profile.id) =>
        (await send('get', `?profileId=${profileId}`).expect(200))
          .body as TailoringStatusDto,
      edits: (id: string) => send('get', `/${id}`),
      dismiss: (id: string) => send('delete', `/${id}`),
    };
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ResumeTailor)
      .useValue(tailor)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
    queue = app.get(TailorQueue);
    worker = app.get(TailorWorker);
  });

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    tailor.tailor.mockReset().mockResolvedValue(TAILORING);
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany({
      where: { userId: SERVICE_LIMITS_ID },
    });
  });

  afterEach(() => log.mockRestore());

  afterAll(() => app.close());

  it('keeps the edits for the owner of the profile, but not the texts', async () => {
    const person = await newPerson();
    const { body } = await person.ask().expect(202);
    expect(body).toMatchObject({
      remaining: LIMIT - 1,
      job: { status: 'QUEUED', secondsLeft: 10 },
    });
    const queued = await prisma.job.findFirstOrThrow();
    expect(queued.input).toMatchObject({ vacancy: 'Backend developer' });
    expect(JSON.stringify(queued.input)).not.toContain('Jane');

    await worker.runNext();

    const { job } = await person.status();
    expect(job).toEqual({ id: queued.id, status: 'DONE' });
    expect((await prisma.job.findFirstOrThrow()).input).toBeNull();
    const { body: edits } = await person.edits(queued.id).expect(200);
    expect(edits).toEqual({
      ...TAILORING,
      notes: ['A NUL  the database refuses'],
      profileUpdatedAt: person.profile.updatedAt.toISOString(),
    });
    const stranger = await newPerson();
    await stranger.edits(queued.id).expect(404);
    await stranger.dismiss(queued.id).expect(404);
    await stranger.ask(person.profile).expect(404);
    expect((await stranger.status(person.profile.id)).job).toBeUndefined();

    await person.dismiss(queued.id).expect(204);
    expect((await person.status()).job).toBeUndefined();
  });

  it('refuses a profile saved since, without counting it', async () => {
    const person = await newPerson();
    const { body } = await person
      .ask({ ...person.profile, updatedAt: PAST })
      .expect(409);

    expect(body).toMatchObject({ code: 'PROFILE_CHANGED' });
    expect((await person.status()).remaining).toBe(LIMIT);
  });

  it('answers 404 when the profile is deleted at the same moment', async () => {
    const person = await newPerson();
    const remove = () =>
      prisma.profileData.delete({ where: { id: person.profile.id } });
    // After the profile was found, before the job refers to it
    const spend = jest
      .spyOn(app.get(Entitlements), 'spend')
      .mockImplementationOnce(async (_tx, { limitsId }, metric) => {
        await remove();
        return { limitsId, metric, periodStart: new Date() };
      });

    await person.ask().expect(404);

    spend.mockRestore();
    expect((await person.status()).remaining).toBe(LIMIT);
  });

  it('takes one vacancy of a user at a time, also of two sent at once', async () => {
    const person = await newPerson();
    const other = await person.addProfile();

    const answers = await Promise.all([person.ask(), person.ask(other)]);

    expect(answers.map(({ status }) => status).sort()).toEqual([202, 409]);
    expect(answers.find(({ status }) => status === 409)!.body).toMatchObject({
      code: 'TAILORING_RUNNING',
    });
    expect((await person.status()).remaining).toBe(LIMIT - 1);
  });

  it('replaces the edits of the same profile only', async () => {
    const person = await newPerson();
    const other = await person.addProfile();
    for (const profile of [person.profile, other, other]) {
      await person.ask(profile).expect(202);
      await worker.runNext();
    }

    expect(await prisma.job.count()).toBe(2);
    expect((await person.status()).job).toMatchObject({ status: 'DONE' });
    const { body } = await person.ask().expect(403);
    expect(body).toMatchObject({ metric: 'aiActions', limit: LIMIT });
    // The refused one must not cost the edits that are there
    expect(await prisma.job.count()).toBe(2);
  });

  it('gives back what is no vacancy, but only so many times a day', async () => {
    tailor.tailor.mockRejectedValue(new TailoringError('NOT_A_VACANCY'));
    const person = await newPerson();
    for (let i = 0; i < FREE_PLAN.aiAttempts.limit; i += 1) {
      await person.ask().expect(202);
      await worker.runNext();
      expect(await person.status()).toMatchObject({
        remaining: LIMIT,
        job: { status: 'FAILED', problem: 'NOT_A_VACANCY' },
      });
    }

    const { body } = await person.ask().expect(403);
    expect(body).toMatchObject({ metric: 'aiAttempts' });
    expect((await person.status()).refusal).toMatchObject({
      metric: 'aiAttempts',
    });
  });

  it('takes nothing from anybody while the model is not paid for', async () => {
    tailor.tailor.mockRejectedValue(new UnpaidModelError());
    const person = await newPerson();
    for (let i = 0; i <= FREE_PLAN.aiAttempts.limit; i += 1) {
      await person.ask().expect(202);
      await worker.runNext();
    }

    const status = await person.status();
    expect(status).toMatchObject({
      remaining: LIMIT,
      job: { status: 'FAILED', problem: 'FAILED' },
    });
    expect(status.refusal).toBeUndefined();
    const service = await prisma.usageCounter.findFirstOrThrow({
      where: { userId: SERVICE_LIMITS_ID, metric: 'aiAttempts' },
    });
    expect(service.value).toBe(0);
  });

  it('stops at the cap of the whole service, without counting it', async () => {
    await prisma.usageCounter.create({
      data: {
        userId: SERVICE_LIMITS_ID,
        metric: 'aiAttempts',
        periodStart: new Date(),
        value: SERVICE_TAILORINGS.limit,
      },
    });
    const person = await newPerson();

    const { body } = await person.ask().expect(503);

    expect(body).toMatchObject({ code: 'SERVICE_LIMIT_REACHED' });
    expect((await person.status()).remaining).toBe(LIMIT);
  });

  it('hands the vacancy of a dead worker to another one', async () => {
    const person = await newPerson();
    await person.ask().expect(202);
    const dead = await queue.claim();
    await expect(queue.claim()).resolves.toBeUndefined();
    await prisma.job.updateMany({ data: { lockedUntil: PAST } });

    const next = await queue.claim();

    expect(next).toMatchObject({ id: dead!.id, attempts: 2 });
    await expect(queue.succeed(dead!, TAILORING)).resolves.toBe(false);
    await expect(queue.succeed(next!, TAILORING)).resolves.toBe(true);
  });

  it.each<
    [string, (person: { userId: string; id: string }) => Promise<unknown>]
  >([
    ['the profile', ({ id }) => prisma.profileData.delete({ where: { id } })],
    [
      'the account',
      ({ userId }) => app.get(UsersService).deleteUserData(userId),
    ],
  ])('stores nothing once %s is deleted', async (_name, remove) => {
    const { ask, userId, profile } = await newPerson();
    await ask().expect(202);
    const run = await queue.claim();

    await remove({ userId, id: profile.id });

    await expect(queue.succeed(run!, TAILORING)).resolves.toBe(false);
    expect(await prisma.job.count()).toBe(0);
  });

  it('deletes edits nobody came for', async () => {
    await (await newPerson()).ask().expect(202);
    await worker.runNext();
    await queue.cleanUp();
    expect(await prisma.job.count()).toBe(1);

    await prisma.job.updateMany({
      data: { finishedAt: new Date(Date.now() - RESULT_KEPT_MS - 1000) },
    });
    await queue.cleanUp();

    expect(await prisma.job.count()).toBe(0);
  });
});
