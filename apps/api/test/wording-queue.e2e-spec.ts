import { generateKeyPairSync } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { Entitlements } from '../src/entitlements/entitlements.service';
import { SERVICE_LIMITS_ID } from '../src/entitlements/usage-counters';
import { FREE_PLAN } from '../src/entitlements/plans';
import { UnpaidModelError } from '../src/language-model/unpaid';
import { PrismaService } from '../src/prisma.service';
import type { TailoringDto } from '../src/tailoring/dto/tailoring.dto';
import { ResumeTailor, TailoringError } from '../src/tailoring/resume-tailor';
import { TailorQueue } from '../src/tailoring/tailor-queue';
import type { WordingInput } from '../src/tailoring/wording';
import { WordingWorker } from '../src/tailoring/wording-worker';
import { setPlans } from './set-plans';

const requirement = (id: string, status: string) => ({
  id,
  text: `Requirement ${id}`,
  kind: 'MUST',
  status,
  evidence: [],
});
const ANSWER = { requirementId: 'r1', path: '/work/1', text: 'Ran Kafka' };
const WORDED = { ...ANSWER, text: 'Ran Kafka in production' };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

/** Against a real Postgres. Deletes every job of the database it runs on. */
describe('wording what a profile lacks (e2e)', () => {
  const tailor = { enabled: true, tailor: jest.fn(), word: jest.fn() };
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let worker: WordingWorker;
  let users = 0;

  /** A new user with a tailoring that is done. */
  const newPerson = async () => {
    const userId = `e2e-word-${process.pid}-${Date.now()}-${++users}`;
    await prisma.user.create({ data: { id: userId } });
    const { id: profileDataId, updatedAt } = await prisma.profileData.create({
      data: {
        title: 'CV',
        createdById: userId,
        content: {
          basics: { name: 'Jane Doe', summary: 'A secret' },
          work: [{ name: 'Globex' }, { name: 'Initech', url: 'https://i.co' }],
        },
      },
    });
    const { id } = await prisma.job.create({
      data: {
        type: 'TAILOR',
        status: 'DONE',
        fileName: '',
        createdById: userId,
        profileDataId,
        usePeriodStart: new Date(),
        finishedAt: new Date(),
        result: {
          vacancy: {
            title: 'Engineer',
            company: '',
            language: 'en',
            requirements: [
              requirement('r1', 'MISSING'),
              requirement('r2', 'SHOWN'),
            ],
          },
          edits: [],
          notes: [],
          profileUpdatedAt: updatedAt.toISOString(),
        },
      },
    });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const auth = `Bearer ${token}`;
    const http = () => request(app.getHttpServer());
    return {
      userId,
      id,
      profileDataId,
      ask: (answers: object[] = [ANSWER], of = id, version = updatedAt) =>
        http()
          .post(`/api/tailorings/${of}/wording`)
          .set('Authorization', auth)
          .send({ updatedAt: version.toISOString(), answers }),
      wording: async () => {
        const { body } = await http()
          .get(`/api/tailorings/${id}`)
          .set('Authorization', auth)
          .expect(200);
        return (body as TailoringDto).wording;
      },
      updatedAt,
    };
  };
  const spent = async (userId: string) =>
    (await prisma.usageCounter.findMany({ where: { userId } }))
      .filter(({ value }) => value > 0)
      .map(({ metric, value }) => [metric, value]);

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
    worker = app.get(WordingWorker);
  });

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    tailor.word.mockReset().mockResolvedValue([WORDED]);
    await prisma.job.deleteMany();
    await prisma.usageCounter.deleteMany({
      where: { userId: SERVICE_LIMITS_ID },
    });
  });

  afterEach(() => jest.restoreAllMocks());
  afterAll(() => app.close());

  it('words the answers once, free for the person, from their entries only', async () => {
    const person = await newPerson();
    const { body } = await person.ask().expect(202);
    expect(body).toMatchObject({ wording: { status: 'QUEUED', texts: [] } });
    await person.ask().expect(409);

    await expect(app.get(TailorQueue).claim()).resolves.toBeUndefined();
    await worker.runNext();

    const [[sent]] = tailor.word.mock.calls as [[WordingInput]];
    expect(sent).toMatchObject({
      answers: [{ ...ANSWER, requirement: 'Requirement r1' }],
      entries: { '/work/1': { name: 'Initech' } },
    });
    expect(JSON.stringify(sent)).not.toMatch(/Jane|secret|Globex|i\.co/);
    expect(await person.wording()).toEqual({
      status: 'DONE',
      texts: [WORDED],
      profileUpdatedAt: person.updatedAt.toISOString(),
    });
    const job = await prisma.job.findUniqueOrThrow({
      where: { tailoringId: person.id },
    });
    expect(job.input).toBeNull();
    expect(await spent(person.userId)).toEqual([]);
    expect(await spent(SERVICE_LIMITS_ID)).toEqual([['aiAttempts', 1]]);
    await person.ask().expect(409);

    await prisma.job.delete({ where: { id: person.id } });
    expect(await prisma.job.count()).toBe(0);
  });

  it('may be asked for again after a failure, so many times a day', async () => {
    tailor.word.mockRejectedValue(new TailoringError('REFUSED'));
    const person = await newPerson();
    for (let i = 0; i <= FREE_PLAN.aiAttempts.limit; i += 1) {
      await person.ask().expect(202);
      await worker.runNext();
      expect(await person.wording()).toEqual({ status: 'FAILED', texts: [] });
    }

    await person.ask().expect(403);
    // The refused one leaves everything as it was
    expect(await person.wording()).toMatchObject({ status: 'FAILED' });
  });

  it('takes nothing from the service while the model is not paid for', async () => {
    tailor.word.mockRejectedValue(new UnpaidModelError());
    const person = await newPerson();
    const { userId } = person;
    // Of the tailoring, which was answered: not to be given back
    await prisma.usageCounter.create({
      data: {
        userId,
        metric: 'aiAttempts',
        periodStart: new Date(),
        value: 1,
      },
    });

    // The second time the person pays with an attempt of their own
    for (let i = 0; i < 2; i += 1) {
      await person.ask().expect(202);
      await worker.runNext();

      expect(await person.wording()).toMatchObject({ status: 'FAILED' });
      expect(await spent(SERVICE_LIMITS_ID)).toEqual([]);
      expect(await spent(userId)).toEqual([['aiAttempts', 1]]);
    }
  });

  it('gives an employee back no tailoring for it', async () => {
    tailor.word.mockRejectedValue(new UnpaidModelError());
    const person = await newPerson();
    const { userId } = person;
    const limitsId = `${userId}-company`;
    const { id: organizationId } = await prisma.organization.create({
      data: { name: 'Acme', limitsId, employeeTailorings: 2 },
    });
    await setPlans(prisma, limitsId, [{ plan: 'COMPANY_25', endsAt: null }]);
    await prisma.user.update({
      where: { id: userId },
      data: { organizationId },
    });
    const { id: employeeId } = await prisma.employee.create({
      data: { organizationId, userId, fullName: 'Jane' },
    });
    const { updatedAt } = await prisma.profileData.update({
      where: { id: person.profileDataId },
      data: {
        organizationId,
        employeeId,
        visibility: 'SHARED_WITH_EMPLOYEE',
        employeeAccess: 'EDIT',
      },
    });
    const counters = [
      limitsId,
      `employees:${limitsId}`,
      `employee:${employeeId}`,
    ];
    // Of the tailoring, which was answered
    const periodStart = new Date();
    await prisma.usageCounter.createMany({
      data: counters.map((id) => ({
        userId: id,
        metric: 'aiActions',
        periodStart,
        value: 1,
      })),
    });

    for (let i = 0; i < 2; i += 1) {
      await person.ask([ANSWER], person.id, updatedAt).expect(202);
      await worker.runNext();
    }

    for (const id of counters) {
      expect(await spent(id)).toEqual([['aiActions', 1]]);
    }
  });

  it('answers 404 when the tailoring is deleted at the same moment', async () => {
    const person = await newPerson();
    // After the tailoring was found, before the job refers to it
    const spend = jest
      .spyOn(app.get(Entitlements), 'spendServiceWide')
      .mockImplementationOnce(async () => {
        await prisma.job.delete({ where: { id: person.id } });
        return {};
      });

    await person.ask().expect(404);

    spend.mockRestore();
    expect(await prisma.job.count()).toBe(0);
  });

  it('refuses what is not of this person, this version or this vacancy', async () => {
    const person = await newPerson();
    const stranger = await newPerson();
    await stranger.ask([ANSWER], person.id).expect(404);
    await person.ask([ANSWER], person.id, new Date(0)).expect(409);
    for (const wrong of [
      { requirementId: 'r2' },
      { requirementId: 'r9' },
      { path: '/work/2' },
      { path: '/basics' },
      { text: ' ' },
    ]) {
      await person.ask([{ ...ANSWER, ...wrong }]).expect(400);
    }
    await person.ask([ANSWER, ANSWER]).expect(400);
    await person.ask([]).expect(400);

    expect(await person.wording()).toBeUndefined();
    expect(await spent(SERVICE_LIMITS_ID)).toEqual([]);
  });
});
