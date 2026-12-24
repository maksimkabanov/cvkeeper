import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { generateKeyPairSync } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { COUNTS_PER_MINUTE } from './site-counts.controller';

type Row = { day: Date; event: string; source: string; count: number };
type Key = Omit<Row, 'count'>;

const BROWSER =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

describe('/api/site-counts', () => {
  const previousKey = process.env.JWT_PUBLIC_KEY;
  let app: INestApplication<App>;
  let rows: Row[] = [];
  let address = 0;

  /** The table; parallel requests are in test/site-counts.e2e-spec.ts. */
  const siteCount = {
    updateMany: ({ where }: { where: Key }) => {
      const found = rows.filter(
        ({ day, event, source }) =>
          day.getTime() === where.day.getTime() &&
          event === where.event &&
          source === where.source,
      );
      for (const row of found) row.count += 1;
      return Promise.resolve({ count: found.length });
    },
    createMany: ({ data }: { data: Key[] }) => {
      rows.push(...data.map((key) => ({ ...key, count: 0 })));
      return Promise.resolve({ count: data.length });
    },
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    }).publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ siteCount })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  beforeEach(() => {
    rows = [];
    address += 1;
  });

  afterEach(() => jest.useRealTimers());

  afterAll(async () => {
    await app.close();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  const send = (
    route: 'visits' | 'sign-up-forms',
    body?: object,
    headers: Record<string, string> = {},
  ) =>
    request(app.getHttpServer())
      .post(`/api/site-counts/${route}`)
      .set({
        'User-Agent': BROWSER,
        'Sec-Fetch-Site': 'same-origin',
        'X-Forwarded-For': `203.0.113.${address}`,
        ...headers,
      })
      .send(body);

  it('adds up the events of a day, visits by source', async () => {
    jest.useFakeTimers({
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout'],
      now: new Date('2026-12-24T23:59:00Z'),
    });
    await send('visits', { source: 'linkedin' }).expect(204);
    await send('visits', { source: 'linkedin' }).expect(204);
    await send('visits', { source: 'direct' }).expect(204);
    await send('sign-up-forms').expect(204);
    jest.setSystemTime(new Date('2026-12-25T00:01:00Z'));
    await send('visits', { source: 'linkedin' }).expect(204);

    // Nothing else is stored
    const day = new Date('2026-12-24');
    expect(rows).toEqual([
      { day, event: 'visit', source: 'linkedin', count: 2 },
      { day, event: 'visit', source: 'direct', count: 1 },
      { day, event: 'signUpForm', source: '', count: 1 },
      {
        day: new Date('2026-12-25'),
        event: 'visit',
        source: 'linkedin',
        count: 1,
      },
    ]);
  });

  it.each([
    ['a source not on the list', { source: 'casino.example' }],
    ['a field of its own', { source: 'direct', page: '/r/secret' }],
    ['no source', {}],
  ])('refuses %s', async (_, body) => {
    await send('visits', body).expect(400);
    expect(rows).toEqual([]);
  });

  it.each([
    ['a crawler', { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }],
    ['a headless browser', { 'User-Agent': 'HeadlessChrome/143.0.0.0' }],
    ['a page of another site', { 'Sec-Fetch-Site': 'cross-site' }],
  ])('leaves out %s without saying so', async (_, headers) => {
    await send('visits', { source: 'direct' }, headers).expect(204);
    await send('sign-up-forms', undefined, headers).expect(204);
    expect(rows).toEqual([]);
  });

  it('counts a phone whose maker has "bot" in its name', async () => {
    const phone = 'Mozilla/5.0 (Linux; Android 13; CUBOT P80) Chrome/143.0';
    await send('visits', { source: 'direct' }, { 'User-Agent': phone });
    expect(rows).toHaveLength(1);
  });

  it('stops one address that sends too many', async () => {
    for (let sent = 0; sent < COUNTS_PER_MINUTE; sent += 1) {
      await send('visits', { source: 'direct' }).expect(204);
    }
    await send('visits', { source: 'direct' }).expect(429);
    expect(rows[0].count).toBe(COUNTS_PER_MINUTE);
  });
});
