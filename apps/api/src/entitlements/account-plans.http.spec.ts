import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { HeldPlan } from '@repo/common-auth';
import { sign, type SignOptions } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import type { PlanDto } from './plan.dto';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
const DAY_MS = 24 * 60 * 60 * 1000;

type Row = { limitsId: string; plans: HeldPlan[]; version: number };

/** `AccountPlans` in memory, and a user with twelve profiles. */
function createPrisma() {
  const rows: Row[] = [];
  return {
    rows,
    user: { findUnique: () => Promise.resolve(null) },
    accountPlans: {
      findUnique: ({ where }: { where: { limitsId: string } }) =>
        Promise.resolve(
          rows.find(({ limitsId }) => limitsId === where.limitsId) ?? null,
        ),
      createMany: ({ data: [row] }: { data: Row[] }) => {
        const taken = rows.some(({ limitsId }) => limitsId === row.limitsId);
        if (!taken) rows.push(row);
        return Promise.resolve({ count: taken ? 0 : 1 });
      },
      updateMany: ({
        where,
        data,
      }: {
        where: { limitsId: string; version: { lt: number } };
        data: Partial<Row>;
      }) => {
        const found = rows.filter(
          (row) =>
            row.limitsId === where.limitsId && row.version < where.version.lt,
        );
        found.forEach((row) => Object.assign(row, data));
        return Promise.resolve({ count: found.length });
      },
    },
    profileData: { count: () => Promise.resolve(12) },
    resumeLink: { count: () => Promise.resolve(1) },
    usageCounter: { findUnique: () => Promise.resolve(null) },
  };
}

describe('the plans of an account', () => {
  const savedKey = process.env.JWT_PUBLIC_KEY;
  const prisma = createPrisma();
  let app: NestExpressApplication;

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

  beforeEach(() => prisma.rows.splice(0));

  afterAll(async () => {
    await app.close();
    if (savedKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = savedKey;
  });

  const token = (claims: object, options: SignOptions) =>
    `Bearer ${sign(claims, keys.privateKey, { algorithm: 'RS256', expiresIn: '1m', ...options })}`;

  const tell = (plans: HeldPlan[], version: number, audience?: string) =>
    request(app.getHttpServer())
      .put('/internal/account-plans')
      .set(
        'Authorization',
        token(
          { plans, version },
          { subject: 'first-id', ...(audience && { audience }) },
        ),
      );
  const order = (plans: HeldPlan[], version: number) =>
    tell(plans, version, 'account-plans').expect(204);

  /** What the user sees, whose account has the limits of `first-id`. */
  const shown = async () => {
    const { body } = await request(app.getHttpServer())
      .get('/api/plan')
      .set(
        'Authorization',
        token({ limitsId: 'first-id' }, { subject: 'user-1' }),
      )
      .expect(200);
    return body as PlanDto;
  };

  it('is Free until auth says otherwise', async () => {
    expect(await shown()).toEqual({
      company: false,
      plan: 'FREE',
      limits: {
        profiles: { limit: 10, used: 12 },
        links: { limit: 5, used: 1 },
        parses: { limit: 3, days: 30, remaining: 3 },
        prints: { limit: 20, days: 30, remaining: 20 },
        aiActions: { limit: 3, days: 30, remaining: 3 },
      },
    });
  });

  it('has the limits of the plan until its end, without a job', async () => {
    const endsAt = new Date(Date.now() + DAY_MS).toISOString();
    await order([{ plan: 'AI', endsAt }], 1);
    expect(await shown()).toMatchObject({
      plan: 'AI',
      endsAt,
      limits: {
        profiles: { limit: 50 },
        parses: { limit: 30 },
        prints: { limit: 20, days: 1 },
        aiActions: { limit: 100 },
      },
    });

    prisma.rows[0].plans[0].endsAt = new Date(Date.now() - 1).toISOString();
    expect(await shown()).toMatchObject({
      plan: 'FREE',
      limits: { profiles: { limit: 10, used: 12 } },
    });
  });

  it('takes an order again and ignores one that comes late', async () => {
    const plus = [{ plan: 'PLUS', endsAt: null }];
    await order(plus, 2);
    await order(plus, 2);
    await order([], 1);
    expect(await shown()).toMatchObject({ plan: 'PLUS' });
    await order([], 3);
    expect(await shown()).toMatchObject({ plan: 'FREE' });
  });

  it('gives nothing for an access token or an order for something else', async () => {
    const plus = [{ plan: 'PLUS', endsAt: null }];
    await tell(plus, 1).expect(401);
    await tell(plus, 1, 'limits-reset').expect(401);
    expect(prisma.rows).toEqual([]);
  });
});
