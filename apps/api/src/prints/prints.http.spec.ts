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
};

/** Keeps the one counter these tests use, as the database would. */
let counter: Counter | null = null;
let deletedAt: Date | null = null;

const prisma = {
  $transaction: <T>(run: (tx: unknown) => Promise<T>) => run(prisma),
  $executeRaw: () => Promise.resolve(0),
  user: { upsert: () => Promise.resolve({ id: 'user-a', deletedAt }) },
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
    counter = { userId: 'first-a', metric: 'prints', periodStart, value };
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
  });

  afterAll(async () => {
    await app.close();
    renderer.mockRestore();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  beforeEach(() => {
    counter = null;
    deletedAt = null;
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
    expect(init?.headers).toMatchObject({ Authorization: `Bearer ${token}` });
    expect(JSON.parse(init?.body as string)).toEqual(BODY);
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

  it('passes on a refusal of the renderer and does not count it', async () => {
    used(3);
    const refusal = { statusCode: 429, message: 'Too many' };
    renderer.mockResolvedValue(
      Response.json(refusal, { status: 429, headers: { 'retry-after': '15' } }),
    );

    const { body } = await print().expect(429).expect('Retry-After', '15');

    expect(body).toEqual(refusal);
    expect(counter?.value).toBe(3);
  });

  it('answers 503 and does not count when the renderer is away', async () => {
    used(3);
    renderer.mockRejectedValue(new TypeError('fetch failed'));

    await print().expect(503);

    expect(counter?.value).toBe(3);
  });

  it('refuses the token of a deleted user', async () => {
    deletedAt = new Date();

    await print().expect(401);

    expect(counter).toBeNull();
    expect(renderer).not.toHaveBeenCalled();
  });
});
