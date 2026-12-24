import { generateKeyPairSync } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const EARLY = new Date('2026-12-02T10:00:00Z');
const LATE = new Date('2026-12-20T10:00:00Z');
const SIGNED_UP = '2026-12-01T10:00:00.000Z';

/** The queries are tested in test/product-steps.e2e-spec.ts. */
const prisma = {
  siteCount: {
    findFirst: () => Promise.resolve({ day: new Date('2026-12-10') }),
    findMany: () =>
      Promise.resolve([
        {
          day: new Date('2026-12-11'),
          event: 'visit',
          source: 'google',
          count: 3,
        },
      ]),
  },
  profileData: {
    groupBy: () =>
      Promise.resolve([
        { createdById: 'only-profile', _max: { updatedAt: EARLY } },
        { createdById: 'came-back-to-edit', _max: { updatedAt: LATE } },
      ]),
  },
  userPreferences: {
    findMany: () => Promise.resolve([{ userId: 'chose', updatedAt: LATE }]),
  },
  usageCounter: {
    findMany: () =>
      Promise.resolve([
        { userId: 'first-id', metric: 'prints', periodStart: EARLY },
        { userId: 'only-profile', metric: 'parses', periodStart: EARLY },
      ]),
  },
};

describe('/internal/product-steps', () => {
  const previousKey = process.env.JWT_PUBLIC_KEY;
  let app: INestApplication<App>;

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
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  const ask = (path: string, body: object, audience?: string) =>
    request(app.getHttpServer())
      .post(`/internal/product-steps/${path}`)
      .set(
        'Authorization',
        `Bearer ${sign({}, keys.privateKey, {
          algorithm: 'RS256',
          subject: 'product-steps',
          expiresIn: '1m',
          ...(audience && { audience }),
        })}`,
      )
      .send(body);

  const account = (id: string, group: string, more: object = {}) => ({
    id,
    group,
    limitsId: id,
    createdAt: SIGNED_UP,
    deletedAt: null,
    returned: false,
    ...more,
  });

  it('adds the steps of the accounts up by group', async () => {
    const accounts = [
      account('only-profile', 'a'),
      account('came-back-to-edit', 'a'),
      account('nothing', 'a'),
      account('chose', 'b'),
      account('seen-by-auth', 'b', { returned: true }),
      // Two accounts of one email: the PDF was made with the first
      account('first-id', 'b', { deletedAt: '2026-12-03T10:00:00.000Z' }),
      account('again', 'b', {
        limitsId: 'first-id',
        createdAt: '2026-12-05T10:00:00.000Z',
      }),
    ];
    const { body } = await ask(
      'accounts',
      { accounts },
      'product-steps',
    ).expect(200);
    expect(body).toEqual([
      { group: 'a', profiles: 2, imports: 1, prints: 0, returned: 1 },
      { group: 'b', profiles: 0, imports: 0, prints: 1, returned: 2 },
    ]);
  });

  it('tells the totals of the site and since when there are any', async () => {
    const { body } = await ask(
      'site-counts',
      { from: '2026-12-01' },
      'product-steps',
    ).expect(200);
    expect(body).toEqual({
      since: '2026-12-10',
      counts: [
        { day: '2026-12-11', event: 'visit', source: 'google', count: 3 },
      ],
    });
  });

  it('takes neither an access token nor a token for something else', async () => {
    for (const audience of [undefined, 'limits-reset']) {
      await ask('accounts', { accounts: [] }, audience).expect(401);
      await ask('site-counts', { from: '2026-12-01' }, audience).expect(401);
    }
  });
});
