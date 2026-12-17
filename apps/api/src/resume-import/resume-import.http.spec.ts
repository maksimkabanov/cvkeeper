import { generateKeyPairSync } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { FREE_PLAN } from '../entitlements/plans';
import { PrismaService } from '../prisma.service';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';
import { RESUME_FILE_MAX_BYTES } from './resume-import.service';

const URL = '/api/resume-import';
const PDF = Buffer.from('%PDF-1.7 test');
const DRAFT = { basics: { name: 'Jane Doe' } };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

type Counter = { metric: string; periodStart: Date; value: number };
type Key = { where: { userId_metric: { metric: string } } };

/** The calls of one user's reading, over counters in memory. */
function createInMemoryPrisma() {
  let counters = new Map<string, Counter>();
  const client = {
    counters: () => counters,
    reset: () => counters.clear(),
    $transaction: async <T>(run: (tx: unknown) => Promise<T>): Promise<T> => {
      const before = new Map(
        [...counters].map(([key, row]) => [key, { ...row }]),
      );
      try {
        return await run(client);
      } catch (error) {
        counters = before;
        throw error;
      }
    },
    $executeRaw: () => Promise.resolve(1),
    user: { upsert: () => Promise.resolve({ deletedAt: null }) },
    profileData: { count: jest.fn() },
    usageCounter: {
      findUnique: ({ where }: Key) =>
        Promise.resolve(counters.get(where.userId_metric.metric) ?? null),
      update: ({ where }: Key) => {
        counters.get(where.userId_metric.metric)!.value += 1;
        return Promise.resolve();
      },
      upsert: ({ create }: { create: Counter }) => {
        counters.set(create.metric, { ...create });
        return Promise.resolve();
      },
      updateMany: ({ where }: { where: { metric: string } }) => {
        counters.get(where.metric)!.value -= 1;
        return Promise.resolve({ count: 1 });
      },
    },
  };
  return client;
}

describe('resume import HTTP API', () => {
  let app: INestApplication<App>;
  const prisma = createInMemoryPrisma();
  const extractor = { enabled: true, read: jest.fn() };
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const token = sign({ sub: 'user-a', email: 'a@b.co' }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: '5m',
  });

  const status = () =>
    request(app.getHttpServer())
      .get(URL)
      .set('Authorization', `Bearer ${token}`);
  const upload = (file = PDF) =>
    request(app.getHttpServer())
      .post(URL)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', file, 'cv.pdf');

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(ResumeExtractor)
      .useValue(extractor)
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
    prisma.reset();
    prisma.profileData.count.mockReset().mockResolvedValue(0);
    extractor.enabled = true;
    extractor.read.mockReset().mockResolvedValue(DRAFT);
  });

  it('needs a signed-in user', async () => {
    await request(app.getHttpServer()).get(URL).expect(401);
    await request(app.getHttpServer()).post(URL).expect(401);
  });

  it('reads one file in a period and then says when the next one may come', async () => {
    const { body: before } = await status().expect(200);
    expect(before).toEqual({
      enabled: true,
      maxFileBytes: RESUME_FILE_MAX_BYTES,
      ...FREE_PLAN.parses,
      remaining: 1,
    });

    const { body } = await upload().expect(200);
    expect(body).toEqual({ content: DRAFT });
    expect(extractor.read).toHaveBeenCalledWith(PDF);

    const { body: refusal } = await upload().expect(403);
    expect(refusal).toMatchObject({ code: 'LIMIT_REACHED', metric: 'parses' });
    const { body: after } = await status().expect(200);
    expect(after).toMatchObject({
      remaining: 0,
      availableAt: (refusal as { availableAt: string }).availableAt,
    });
    expect(extractor.read).toHaveBeenCalledTimes(1);
    // A refused reading is not an attempt
    expect(prisma.counters().get('parseAttempts')?.value).toBe(1);
  });

  it('gives a failed reading back, but only so many times a day', async () => {
    extractor.read.mockRejectedValue(new ResumeFileError('NOT_A_RESUME'));

    for (let i = 0; i < FREE_PLAN.parseAttempts.limit; i += 1) {
      const { body } = await upload().expect(422);
      expect(body).toMatchObject({ statusCode: 422, code: 'NOT_A_RESUME' });
    }

    const { body: refusal } = await upload().expect(403);
    expect(refusal).toMatchObject({ metric: 'parseAttempts' });
    const { body: after } = await status().expect(200);
    expect(after).toMatchObject({ remaining: 1 });
  });

  it('answers 503 and gives the reading back when the model fails', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    extractor.read.mockRejectedValue(new Error('overloaded'));

    await upload().expect(503);

    expect(log).toHaveBeenCalled();
    expect(prisma.counters().get('parses')?.value).toBe(0);
    log.mockRestore();
  });

  it('reads nothing when there is no room for the profile', async () => {
    prisma.profileData.count.mockResolvedValue(FREE_PLAN.profiles);

    const { body } = await upload().expect(403);

    expect(body).toMatchObject({ metric: 'profiles' });
    expect(extractor.read).not.toHaveBeenCalled();
  });

  it('refuses a wrong file without counting it', async () => {
    const { body } = await upload(Buffer.from('PK\u0003\u0004 docx')).expect(
      422,
    );
    expect(body).toMatchObject({ code: 'NOT_A_PDF' });
    await upload(Buffer.alloc(RESUME_FILE_MAX_BYTES + 1)).expect(413);
    await request(app.getHttpServer())
      .post(URL)
      .set('Authorization', `Bearer ${token}`)
      .expect(400);

    expect(prisma.counters().size).toBe(0);
  });

  it('is off without a model', async () => {
    extractor.enabled = false;

    await upload().expect(503);
    const { body } = await status().expect(200);
    expect(body).toMatchObject({ enabled: false });
    expect(prisma.counters().size).toBe(0);
  });

  it('refuses a file when too many are being read', async () => {
    let finish = () => {};
    extractor.read.mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve(DRAFT);
      }),
    );
    jest.spyOn(prisma.usageCounter, 'findUnique').mockResolvedValue(null);

    const running = [1, 2, 3].map(() => upload().then((r) => r.status));
    while (extractor.read.mock.calls.length < 3) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    await upload().expect(503);

    finish();
    await expect(Promise.all(running)).resolves.toEqual([200, 200, 200]);
    jest.restoreAllMocks();
  });
});
