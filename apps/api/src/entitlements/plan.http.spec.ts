import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import type { AccountPlan } from '../generated/client';
import { PrismaService } from '../prisma.service';
import type { PlanDto } from './plan.dto';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
const DAY_MS = 24 * 60 * 60 * 1000;

/** `AccountPlan` in memory, and a user with twelve profiles. */
function createPrisma() {
  const rows: Pick<AccountPlan, 'limitsId' | 'plan' | 'endsAt'>[] = [];
  return {
    rows,
    user: { findUnique: () => Promise.resolve(null) },
    accountPlan: {
      findMany: ({ where }: { where: { limitsId: string } }) =>
        Promise.resolve(
          rows.filter(({ limitsId }) => limitsId === where.limitsId),
        ),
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

  const token = () =>
    `Bearer ${sign({ limitsId: 'first-id' }, keys.privateKey, { algorithm: 'RS256', expiresIn: '1m', subject: 'user-1' })}`;

  /** What the user sees, whose account has the limits of `first-id`. */
  const shown = async () => {
    const { body } = await request(app.getHttpServer())
      .get('/api/plan')
      .set('Authorization', token())
      .expect(200);
    return body as PlanDto;
  };

  it('is Free without one', async () => {
    expect(await shown()).toEqual({
      company: false,
      plan: 'FREE',
      limits: {
        profiles: { limit: 5, used: 12 },
        links: { limit: 5, used: 1 },
        parses: { limit: 3, days: 30, remaining: 3 },
        prints: { limit: 20, days: 30, remaining: 20 },
        aiActions: { limit: 3, days: 30, remaining: 3 },
      },
    });
  });

  it('has the limits of the plan until its end, without a job', async () => {
    const endsAt = new Date(Date.now() + DAY_MS);
    prisma.rows.push({ limitsId: 'first-id', plan: 'AI', endsAt });
    prisma.rows.push({ limitsId: 'other-id', plan: 'COMPANY_25', endsAt });
    expect(await shown()).toMatchObject({
      plan: 'AI',
      endsAt: endsAt.toISOString(),
      limits: {
        profiles: { limit: 50 },
        parses: { limit: 30 },
        prints: { limit: 20, days: 1 },
        aiActions: { limit: 100 },
      },
    });

    prisma.rows[0].endsAt = new Date(Date.now() - 1);
    expect(await shown()).toMatchObject({
      plan: 'FREE',
      limits: { profiles: { limit: 5, used: 12 } },
    });
  });
});
