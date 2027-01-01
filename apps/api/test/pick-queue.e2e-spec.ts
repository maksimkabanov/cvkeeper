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
import { SERVICE_LIMITS_ID } from '../src/entitlements/usage-counters';
import { UnpaidModelError } from '../src/language-model/unpaid';
import { PrismaService } from '../src/prisma.service';
import type { PickDto, PickStatusDto } from '../src/tailoring/dto/pick.dto';
import type { TailoringStatusDto } from '../src/tailoring/dto/tailoring.dto';
import { PickWorker } from '../src/tailoring/pick-worker';
import type { PickingInput } from '../src/tailoring/picking';
import { ResumeTailor, TailoringError } from '../src/tailoring/resume-tailor';
import { TailorWorker } from '../src/tailoring/tailor-worker';
import type { WaitingResultsDto } from '../src/waiting-results/waiting-results.dto';

const VACANCY = 'Backend developer';
const LIMIT = FREE_PLAN.aiActions.limit;
const PICKING = {
  vacancy: { title: 'Engineer', company: '', language: 'en', requirements: [] },
  picks: [{ path: '/work/0', text: 'Acme', requirementIds: [], reason: '' }],
};
const TAILORING = { vacancy: PICKING.vacancy, edits: [], notes: [] };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres. Deletes every job of the database it runs on. */
describe('picking from the history for a vacancy (e2e)', () => {
  const tailor = { enabled: true, pick: jest.fn(), tailor: jest.fn() };
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let users = 0;

  /** A new user with a history. */
  const newPerson = async () => {
    const userId = `e2e-pick-${process.pid}-${Date.now()}-${++users}`;
    await prisma.user.create({ data: { id: userId } });
    const { updatedAt } = await prisma.experience.create({
      data: {
        userId,
        content: {
          work: [{ name: 'Acme', url: 'https://acme.example' }],
          references: [{ name: 'Bob Roe' }],
        },
      },
    });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: 'get' | 'post' | 'put' | 'delete', path: string) =>
      request(app.getHttpServer())
        [method](`/api/${path}`)
        .set('Authorization', `Bearer ${token}`);
    const texts = { vacancy: VACANCY, wishes: '', language: 'en' };
    const ask = (change = {}) =>
      send('post', 'experience/picks').send({
        ...texts,
        updatedAt: updatedAt.toISOString(),
        ...change,
      });
    const status = async () =>
      (await send('get', 'experience/picks').expect(200)).body as PickStatusDto;
    return {
      userId,
      send,
      ask,
      status,
      /** Asks and waits for the answer. */
      pick: async () => {
        await ask().expect(202);
        await app.get(PickWorker).runNext();
        const { job } = await status();
        const { body } = await send('get', `experience/picks/${job!.id}`);
        return { id: job!.id, ...(body as PickDto) };
      },
      /** A new resume, named among those made for the vacancy. */
      makeResume: async (vacancyId?: string) => {
        const profile = await prisma.profileData.create({
          data: { title: 'CV', createdById: userId, content: { work: [] } },
        });
        if (vacancyId) {
          await send(
            'put',
            `vacancies/${vacancyId}/profiles/${profile.id}`,
          ).expect(204);
        }
        return profile;
      },
      tailor: (profile: { id: string; updatedAt: Date }, change = {}) =>
        send('post', 'tailorings').send({
          ...texts,
          profileId: profile.id,
          updatedAt: profile.updatedAt.toISOString(),
          ...change,
        }),
      tailoring: async (profileId: string) =>
        (await send('get', `tailorings?profileId=${profileId}`).expect(200))
          .body as TailoringStatusDto,
    };
  };
  const readEdits = () => app.get(TailorWorker).runNext();
  const spent = async (userId: string) =>
    Object.fromEntries(
      (await prisma.usageCounter.findMany({ where: { userId } }))
        .filter(({ value }) => value > 0)
        .map(({ metric, value }) => [metric, value]),
    );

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
  });

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    tailor.pick.mockReset().mockResolvedValue(PICKING);
    tailor.tailor.mockReset().mockResolvedValue(TAILORING);
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany({
      where: { userId: SERVICE_LIMITS_ID },
    });
  });

  afterEach(() => jest.restoreAllMocks());
  afterAll(() => app.close());

  it('gives the picks to their user only, and keeps the vacancy but not the texts', async () => {
    const person = await newPerson();
    const stranger = await newPerson();
    const { body } = await person.ask().expect(202);
    expect(body).toMatchObject({
      enabled: true,
      remaining: LIMIT - 1,
      job: { status: 'QUEUED' },
    });
    await person.ask().expect(409);
    await app.get(PickWorker).runNext();

    const [[sent]] = tailor.pick.mock.calls as [[PickingInput]];
    expect(sent.experience).toEqual({ work: [{ name: 'Acme' }] });
    const { job } = await person.status();
    const stored = await prisma.job.findUniqueOrThrow({
      where: { id: job!.id },
    });
    expect(stored.input).toBeNull();
    const path = `experience/picks/${job!.id}`;
    const { body: picks } = await person.send('get', path).expect(200);
    expect(picks).toMatchObject({ ...PICKING, vacancyId: stored.vacancyId });
    await person.send('get', `vacancies/${stored.vacancyId}`).expect(200);

    await stranger.send('get', path).expect(404);
    await stranger.send('delete', path).expect(404);
    await person.send('delete', path).expect(204);
    expect((await person.status()).job).toBeUndefined();
  });

  it('tells about the end until the user has seen it', async () => {
    const person = await newPerson();
    const waiting = async () =>
      (await person.send('get', 'waiting-results').expect(200))
        .body as WaitingResultsDto;
    const { id } = await person.pick();
    expect((await waiting()).pick).toEqual({ id, status: 'DONE' });
    const next = await person.pick();
    expect((await waiting()).pick).toMatchObject({ id: next.id });
    await person
      .send('post', 'waiting-results/seen')
      .send({ ids: [next.id] })
      .expect(204);
    expect((await waiting()).pick).toBeUndefined();
    await person.send('get', `experience/picks/${id}`).expect(200);
  });

  it('refuses another version, an empty history and accounts of companies', async () => {
    const person = await newPerson();
    await person.ask({ updatedAt: new Date(0).toISOString() }).expect(409);
    await person.ask({ vacancy: ' ' }).expect(400);

    const empty = await newPerson();
    const { updatedAt } = await prisma.experience.update({
      where: { userId: empty.userId },
      data: { content: { work: [] } },
    });
    await empty.ask({ updatedAt: updatedAt.toISOString() }).expect(400);

    const { id } = await prisma.organization.create({
      data: { name: 'Acme', limitsId: person.userId },
    });
    await prisma.user.update({
      where: { id: person.userId },
      data: { organizationId: id },
    });
    await person.ask().expect(403);
    expect(await person.status()).toMatchObject({ enabled: false });
    expect(await spent(SERVICE_LIMITS_ID)).toEqual({});
  });

  it.each([
    ['TOO_LONG', new TailoringError('TOO_LONG'), { aiAttempts: 1 }],
    ['FAILED', new UnpaidModelError(), {}],
  ])('gives the use back after %s', async (problem, error, left) => {
    tailor.pick.mockRejectedValue(error);
    const person = await newPerson();
    await person.ask().expect(202);
    await app.get(PickWorker).runNext();

    expect((await person.status()).job).toMatchObject({
      status: 'FAILED',
      problem,
    });
    expect(await spent(person.userId)).toEqual(left);
  });

  describe('the tailoring it pays for', () => {
    it('is the first one of the resume made of it, also with no uses left', async () => {
      const person = await newPerson();
      const { vacancyId } = await person.pick();
      const resume = await person.makeResume(vacancyId);
      await prisma.usageCounter.update({
        where: {
          userId_metric: { userId: person.userId, metric: 'aiActions' },
        },
        data: { value: LIMIT },
      });
      expect(await person.tailoring(resume.id)).toMatchObject({
        coveredVacancyId: vacancyId,
      });

      // The same text, whatever happened to its spaces
      await person.tailor(resume, { vacancy: ` ${VACANCY}\n` }).expect(202);
      await readEdits();

      expect(await spent(person.userId)).toEqual({
        aiActions: LIMIT,
        aiAttempts: 1,
      });
      expect(await spent(SERVICE_LIMITS_ID)).toEqual({ aiAttempts: 2 });
      const { coveredVacancyId, job } = await person.tailoring(resume.id);
      expect(coveredVacancyId).toBeUndefined();

      await person.tailor(resume).expect(403);
      await person.send('delete', `tailorings/${job!.id}`).expect(204);
      await person.tailor(resume).expect(403);
      await person.tailor(await person.makeResume(vacancyId)).expect(403);
    });

    it.each([
      ['another vacancy', { vacancy: 'Cook' }, 'made'],
      ['a resume made for something else', {}, 'unnamed'],
      ['a resume that was there before', {}, 'older'],
    ])('is not one for %s', async (_name, change, which) => {
      const person = await newPerson();
      const older = await person.makeResume();
      const { vacancyId } = await person.pick();
      await person
        .send('put', `vacancies/${vacancyId}/profiles/${older.id}`)
        .expect(204);
      const resumes = {
        older,
        unnamed: await person.makeResume(),
        made: await person.makeResume(vacancyId),
      };

      await person
        .tailor(resumes[which as keyof typeof resumes], change)
        .expect(202);

      expect(await spent(person.userId)).toMatchObject({ aiActions: 2 });
    });

    it('may be asked for again after a failure, as an attempt of the user', async () => {
      const person = await newPerson();
      const resume = await person.makeResume((await person.pick()).vacancyId);
      tailor.tailor.mockRejectedValue(new TailoringError('REFUSED'));
      for (const aiAttempts of [1, 2, 3]) {
        await person.tailor(resume).expect(202);
        await readEdits();
        expect(await spent(person.userId)).toEqual({
          aiActions: 1,
          aiAttempts,
        });
      }

      tailor.tailor.mockResolvedValue(TAILORING);
      await person.tailor(resume).expect(202);
      await readEdits();
      expect(await spent(person.userId)).toMatchObject({ aiActions: 1 });
      await person.tailor(resume).expect(202);
      expect(await spent(person.userId)).toMatchObject({ aiActions: 2 });
    });

    it('costs nothing while the model is not paid for', async () => {
      const person = await newPerson();
      const resume = await person.makeResume((await person.pick()).vacancyId);
      tailor.tailor.mockRejectedValue(new UnpaidModelError());
      for (let i = 0; i < 2; i += 1) {
        await person.tailor(resume).expect(202);
        await readEdits();
        expect(await spent(person.userId)).toEqual({
          aiActions: 1,
          aiAttempts: 1,
        });
        expect(await spent(SERVICE_LIMITS_ID)).toEqual({ aiAttempts: 1 });
      }

      tailor.tailor.mockResolvedValue(TAILORING);
      await person.tailor(resume).expect(202);
      expect(await spent(person.userId)).toEqual({
        aiActions: 1,
        aiAttempts: 1,
      });
    });

    it('is not promised when the attempts of the day are used up', async () => {
      const person = await newPerson();
      const resume = await person.makeResume((await person.pick()).vacancyId);
      tailor.tailor.mockRejectedValue(new TailoringError('REFUSED'));
      await person.tailor(resume).expect(202);
      await readEdits();
      expect(await person.tailoring(resume.id)).toHaveProperty(
        'coveredVacancyId',
      );
      await prisma.usageCounter.update({
        where: {
          userId_metric: { userId: person.userId, metric: 'aiAttempts' },
        },
        data: { value: FREE_PLAN.aiAttempts.limit },
      });

      expect(await person.tailoring(resume.id)).not.toHaveProperty(
        'coveredVacancyId',
      );
      await person.tailor(resume).expect(403);
    });
  });
});
