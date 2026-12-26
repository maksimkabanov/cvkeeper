import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { FREE_PLAN } from '../entitlements/plans';
import { PrismaService } from '../prisma.service';
import {
  TAILORINGS_MAX,
  VACANCY_MAX_LENGTH,
  WISHES_MAX_LENGTH,
} from './dto/tailoring.dto';
import { ResumeTailor } from './resume-tailor';
import { TailorQueue } from './tailor-queue';
import { createResumeTailor } from './tailoring.module';

const URL = '/api/tailorings';
const BODY = {
  profileId: 'pd-1',
  updatedAt: '2026-12-24T10:00:00.000Z',
  vacancy: 'Backend developer',
  wishes: '',
  language: 'en',
};
const JOB = { id: 'job-1', status: 'QUEUED', secondsLeft: 10 };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('tailoring HTTP API', () => {
  let app: INestApplication<App>;
  const tailor = { enabled: true };
  const queue = {
    add: jest.fn(),
    addMany: jest.fn(),
    current: jest.fn(),
    result: jest.fn(),
    dismiss: jest.fn(),
  };
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const token = sign(
    { sub: 'user-a', email: 'a@b.co', limitsId: 'first-a' },
    keys.privateKey,
    { algorithm: 'RS256', expiresIn: '5m' },
  );
  const send = (method: 'get' | 'post' | 'delete', path = '') =>
    request(app.getHttpServer())
      [method](URL + path)
      .set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        accountPlans: { findUnique: () => Promise.resolve(null) },
        user: { findUnique: () => Promise.resolve(null) },
        usageCounter: { findUnique: () => Promise.resolve(null) },
      })
      .overrideProvider(ResumeTailor)
      .useValue(tailor)
      .overrideProvider(TailorQueue)
      .useValue(queue)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  beforeEach(() => {
    jest.resetAllMocks();
    tailor.enabled = true;
    queue.add.mockResolvedValue(true);
  });

  it('needs a signed-in user', async () => {
    const server = app.getHttpServer();
    await request(server).get(`${URL}?profileId=pd-1`).expect(401);
    await request(server).post(URL).send(BODY).expect(401);
    await request(server).get(`${URL}/job-1`).expect(401);
    await request(server).delete(`${URL}/job-1`).expect(401);
  });

  it('queues a vacancy and answers with the status of its profile', async () => {
    queue.current.mockResolvedValue(JOB);

    const { body } = await send('post').send(BODY).expect(202);

    expect(body).toEqual({
      enabled: true,
      ...FREE_PLAN.aiActions,
      remaining: FREE_PLAN.aiActions.limit,
      job: JOB,
    });
    expect(queue.add).toHaveBeenCalledWith(
      { userId: 'user-a', limitsId: 'first-a' },
      BODY,
    );
    const { body: status } = await send('get', '?profileId=pd-1').expect(200);
    expect(status).toEqual(body);
  });

  it.each([
    ['a blank vacancy', { vacancy: ' \n' }],
    ['a huge vacancy', { vacancy: 'a'.repeat(VACANCY_MAX_LENGTH + 1) }],
    ['huge wishes', { wishes: 'a'.repeat(WISHES_MAX_LENGTH + 1) }],
    ['an unknown language', { language: 'de' }],
    ['a date without a time', { updatedAt: '2026-12-24' }],
    ['no profile', { profileId: undefined }],
  ])('refuses %s', async (_name, change) => {
    await send('post')
      .send({ ...BODY, ...change })
      .expect(400);
    expect(queue.add).not.toHaveBeenCalled();
  });

  describe('for many profiles', () => {
    const MANY = { ...BODY, profileId: undefined, updatedAt: undefined };
    const ask = (profileIds: unknown) =>
      request(app.getHttpServer())
        .post('/api/company/tailorings')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...MANY, profileIds });

    afterEach(() => delete process.env.COMPANIES_ENABLED);

    it.each([
      ['none', []],
      ['the same one twice', ['pd-1', 'pd-1']],
      ['no list', 'pd-1'],
      [
        'too many',
        Array.from({ length: TAILORINGS_MAX + 1 }, (_, index) => `pd-${index}`),
      ],
    ])('refuses %s', async (_name, profileIds) => {
      process.env.COMPANIES_ENABLED = 'true';
      await ask(profileIds).expect(400);
      expect(queue.addMany).not.toHaveBeenCalled();
    });

    it('takes nothing while companies or tailoring are off', async () => {
      await ask(['pd-1']).expect(404);
      process.env.COMPANIES_ENABLED = 'true';
      tailor.enabled = false;
      await ask(['pd-1']).expect(503);
      expect(queue.addMany).not.toHaveBeenCalled();
    });
  });

  it('answers 404 for a profile the user does not have', async () => {
    queue.add.mockResolvedValue(false);

    await send('post').send(BODY).expect(404);
  });

  it('takes nothing while it is switched off, and says so', async () => {
    tailor.enabled = false;

    await send('post').send(BODY).expect(503);
    expect(queue.add).not.toHaveBeenCalled();
    const { body } = await send('get', '?profileId=pd-1').expect(200);
    expect(body).toMatchObject({ enabled: false });
  });

  it.each([
    [true, { ANTHROPIC_API_KEY: 'key', TAILORING_ENABLED: 'true' }],
    [false, { ANTHROPIC_API_KEY: 'key' }],
    [false, { ANTHROPIC_API_KEY: 'key', TAILORING_ENABLED: '' }],
    [false, { ANTHROPIC_API_KEY: 'key', TAILORING_ENABLED: 'false' }],
    [false, { TAILORING_ENABLED: 'true' }],
  ])('is switched on: %s with %j, in every NODE_ENV', (enabled, env) => {
    for (const NODE_ENV of ['production', 'development']) {
      expect(createResumeTailor({ ...env, NODE_ENV }).enabled).toBe(enabled);
    }
  });
});
