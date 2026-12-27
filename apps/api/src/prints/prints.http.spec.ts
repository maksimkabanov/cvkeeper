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
import { PrintWorker } from './print-worker';

const URL = '/api/prints';
const BODY = { templateId: 'classic', data: { basics: { name: 'Jane Doe' } } };
const PDF = '%PDF-1.7 test';
const DISPOSITION = 'attachment; filename="Jane Doe.pdf"';
const { limit, days } = FREE_PLAN.prints;

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

type Counter = {
  userId: string;
  metric: string;
  periodStart: Date;
  value: number;
  days: number | null;
};

/** Keeps the one counter these tests use, as the database would. */
let counter: Counter | null = null;
let deletedAt: Date | null = null;
/** Names in the saved profiles of the user. */
let savedNames: string[] = [];

type Job = Record<string, unknown> & { id: string; status: string };
let jobs: Job[] = [];
const isJob = (job: Job, where: { id?: string; createdById?: string }) =>
  (!where.id || job.id === where.id) &&
  (!where.createdById || job.createdById === where.createdById);

const prisma = {
  $transaction: <T>(run: (tx: unknown) => Promise<T>) => run(prisma),
  $executeRaw: () => Promise.resolve(0),
  user: {
    upsert: () => Promise.resolve({ id: 'user-a', deletedAt }),
    findUnique: () => Promise.resolve(null),
  },
  // The saved names, or the claim of the worker: the oldest job that waits
  $queryRaw: ({ raw }: TemplateStringsArray) => {
    if (raw.join('').includes('basics,name')) {
      return Promise.resolve(savedNames.map((name) => ({ name })));
    }
    const job = jobs.find(({ status }) => status === 'QUEUED');
    if (!job) return Promise.resolve([]);
    job.status = 'RUNNING';
    job.attempts = Number(job.attempts) + 1;
    return Promise.resolve([
      { id: job.id, attempts: job.attempts, request: job.file },
    ]);
  },
  job: {
    count: () => Promise.resolve(0),
    findMany: () => Promise.resolve([]),
    create: ({ data }: { data: object }) => {
      const job = {
        ...data,
        id: `job-${jobs.length + 1}`,
        status: 'QUEUED',
        attempts: 0,
        problem: null,
        createdAt: new Date(),
      };
      jobs.push(job);
      return Promise.resolve(job);
    },
    findFirst: ({ where }: { where: { id: string; status?: string } }) =>
      Promise.resolve(
        jobs.find(
          (job) =>
            isJob(job, where) && (!where.status || job.status === where.status),
        ) ?? null,
      ),
    findUniqueOrThrow: ({ where }: { where: { id: string } }) =>
      Promise.resolve(jobs.find((job) => isJob(job, where))),
    updateMany: ({ where, data }: { where: { id: string }; data: object }) => {
      const job = jobs.find((each) => isJob(each, where));
      if (job) Object.assign(job, data);
      return Promise.resolve({ count: job ? 1 : 0 });
    },
    deleteMany: ({ where }: { where: { id?: string } }) => {
      if (where.id) jobs = jobs.filter((job) => !isJob(job, where));
      return Promise.resolve({ count: 1 });
    },
  },
  accountPlans: { findUnique: () => Promise.resolve(null) },
  usageCounter: {
    findUnique: () => Promise.resolve(counter && { ...counter }),
    update: () => {
      counter!.value += 1;
      return Promise.resolve(counter);
    },
    upsert: ({ create }: { create: Counter }) => {
      counter = { ...create };
      return Promise.resolve(counter);
    },
    updateMany: () => {
      counter!.value -= 1;
      return Promise.resolve({ count: 1 });
    },
  },
};

describe('prints HTTP API', () => {
  let app: INestApplication<App>;
  const renderer = jest.spyOn(globalThis, 'fetch');
  const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  const previousKey = process.env.JWT_PUBLIC_KEY;
  /** Of a user whose earlier account of the same email was deleted. */
  const token = sign({ sub: 'user-a', limitsId: 'first-a' }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: '5m',
  });

  const print = () =>
    request(app.getHttpServer())
      .post(URL)
      .set('Cookie', `access_token=${token}`)
      .send(BODY);
  const allowance = async () => {
    const { body } = await request(app.getHttpServer())
      .get(URL)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    return body as Record<string, unknown>;
  };
  const used = (value: number) => {
    const periodStart = new Date();
    counter = {
      userId: 'first-a',
      metric: 'prints',
      periodStart,
      value,
      days: 30,
    };
    return periodStart;
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    app.get(PrintWorker).start();
  });

  afterAll(async () => {
    await app.close();
    renderer.mockRestore();
    log.mockRestore();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  beforeEach(() => {
    jobs = [];
    counter = null;
    deletedAt = null;
    savedNames = [];
    renderer.mockReset();
    renderer.mockImplementation(() =>
      Promise.resolve(
        new Response(PDF, { headers: { 'content-disposition': DISPOSITION } }),
      ),
    );
  });

  it('needs a signed-in user', async () => {
    await request(app.getHttpServer()).get(URL).expect(401);
    await request(app.getHttpServer()).post(URL).send(BODY).expect(401);
    expect(renderer).not.toHaveBeenCalled();
  });

  it("gives the renderer's PDF and counts it", async () => {
    expect(await allowance()).toEqual({ limit, days, remaining: limit });

    const response = await print()
      .expect(200)
      .expect('Content-Type', 'application/pdf')
      .expect('Content-Disposition', DISPOSITION);

    expect((response.body as Buffer).toString()).toBe(PDF);
    const [url, init] = renderer.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:3004/api/render/pdf');
    // Not the token of the user: the queue may outlive it
    expect(JSON.stringify(init?.headers)).not.toContain(token);
    expect(JSON.parse((init?.body as Buffer).toString())).toEqual(BODY);
    // The request is gone, the PDF is kept
    expect(jobs).toMatchObject([{ status: 'DONE', file: null }]);
    expect(counter).toMatchObject({
      userId: 'first-a',
      metric: 'prints',
      value: 1,
    });
    expect(await allowance()).toMatchObject({ remaining: limit - 1 });
  });

  it('refuses a print over the limit without asking the renderer', async () => {
    const periodStart = used(limit);
    const availableAt = new Date(
      periodStart.getTime() + days * 24 * 60 * 60 * 1000,
    ).toISOString();

    const { body } = await print().expect(403);

    expect(body).toMatchObject({
      code: 'LIMIT_REACHED',
      metric: 'prints',
      limit,
      availableAt,
    });
    expect(await allowance()).toMatchObject({ remaining: 0, availableAt });
    expect(renderer).not.toHaveBeenCalled();
  });

  describe('of a person with as many names as allowed', () => {
    beforeEach(() => {
      process.env.COMPANIES_ENABLED = 'true';
      savedNames = ['Ann', 'Анна', 'Anna'];
    });
    afterEach(() => {
      delete process.env.COMPANIES_ENABLED;
    });

    const printAs = (path: string, name: unknown) =>
      request(app.getHttpServer())
        .post(`${URL}${path}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ ...BODY, data: { basics: { name } } });

    it.each(['', '/jobs'])(
      'refuses one more at %p and does not count it',
      async (path) => {
        const { body } = await printAs(path, 'Bob').expect(403);

        expect(body).toMatchObject({
          code: 'LIMIT_REACHED',
          metric: 'names',
          limit: 3,
        });
        expect(jobs).toEqual([]);
        expect(await allowance()).toMatchObject({ remaining: limit });
      },
    );

    it.each([' ANN ', '', undefined])('prints the name %p', async (name) => {
      await printAs('', name).expect(200);
    });

    it('prints a name that is not saved while there is room for it', async () => {
      savedNames = ['Ann', 'ann', 'Anna'];
      await printAs('', 'Bob').expect(200);
    });

    it('prints any name while there are no company accounts', async () => {
      delete process.env.COMPANIES_ENABLED;
      await printAs('', 'Bob').expect(200);
    });
  });

  it('prints through the queue', async () => {
    const as = (user: string) => {
      const other = sign({ sub: user }, keys.privateKey, {
        algorithm: 'RS256',
      });
      return (path: string) =>
        request(app.getHttpServer())
          .get(`${URL}/jobs/${path}`)
          .set('Authorization', `Bearer ${other}`);
    };
    const { body } = await request(app.getHttpServer())
      .post(`${URL}/jobs`)
      .set('Authorization', `Bearer ${token}`)
      .send(BODY)
      .expect(202);
    const { id } = body as { id: string };

    const mine = as('user-a');
    const { body: job } = await mine(id).expect(200);
    expect(job).toEqual({ id, status: 'DONE' });
    const response = await mine(`${id}/pdf`)
      .expect(200)
      .expect('Content-Disposition', DISPOSITION);
    expect((response.body as Buffer).toString()).toBe(PDF);

    await as('user-b')(id).expect(404);
    await as('user-b')(`${id}/pdf`).expect(404);
  });

  it('tells a refusal of the renderer and does not count it', async () => {
    used(3);
    renderer.mockResolvedValue(Response.json({}, { status: 400 }));

    await print().expect(422);

    expect(renderer).toHaveBeenCalledTimes(1);
    expect(counter?.value).toBe(3);
  });

  it('answers 503 and does not count when the renderer is away', async () => {
    used(3);
    renderer.mockRejectedValue(new TypeError('fetch failed'));

    await print().expect(503);

    expect(renderer).toHaveBeenCalledTimes(2);
    expect(counter?.value).toBe(3);
  });

  it('refuses the token of a deleted user', async () => {
    deletedAt = new Date();

    await print().expect(401);

    expect(counter).toBeNull();
    expect(renderer).not.toHaveBeenCalled();
  });
});
