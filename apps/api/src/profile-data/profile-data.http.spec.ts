import { createHmac, generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';

/**
 * HTTP-level tests that boot the real AppModule (routing, auth guard,
 * validation) with an in-memory Prisma replacement, so they run in CI
 * without a database.
 */

function rsaKeyPair() {
  return generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

// Stands in for the auth service: the test signs with the private key, the
// app under test only gets the public key.
const keys = rsaKeyPair();
const otherKeys = rsaKeyPair();

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString('base64url');

/** Builds a token by hand, for algorithms jsonwebtoken refuses to sign with. */
function handMadeToken(
  header: Record<string, string>,
  payload: Record<string, unknown>,
  signature: (signingInput: string) => string,
) {
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(
    JSON.stringify(payload),
  )}`;
  return `${signingInput}.${signature(signingInput)}`;
}

const validPayload = () => ({
  sub: 'user-a',
  email: 'user-a@example.com',
  exp: Math.floor(Date.now() / 1000) + 300,
});

type Row = {
  id: string;
  title: string;
  content: unknown;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
};

function createInMemoryPrisma() {
  let rows: Row[] = [];
  let nextId = 1;

  const matches = (row: Row, where: Partial<Row>) =>
    Object.entries(where).every(
      ([key, value]) => row[key as keyof Row] === value,
    );

  return {
    reset: () => {
      rows = [];
      nextId = 1;
    },
    profileData: {
      create: ({
        data,
      }: {
        data: Omit<Row, 'id' | 'createdAt' | 'updatedAt'>;
      }) => {
        const now = new Date();
        const row = {
          ...data,
          id: `pd-${nextId++}`,
          createdAt: now,
          updatedAt: now,
        };
        rows.push(row);
        return Promise.resolve(row);
      },
      findMany: ({ where }: { where: Partial<Row> }) =>
        Promise.resolve(rows.filter((row) => matches(row, where))),
      findFirst: ({ where }: { where: Partial<Row> }) =>
        Promise.resolve(rows.find((row) => matches(row, where)) ?? null),
      update: ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<Row>;
      }) => {
        const row = rows.find((r) => r.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return Promise.resolve(row);
      },
      delete: ({ where }: { where: { id: string } }) => {
        const row = rows.find((r) => r.id === where.id)!;
        rows = rows.filter((r) => r.id !== where.id);
        return Promise.resolve(row);
      },
    },
  };
}

const tokenFor = (userId: string) =>
  sign({ sub: userId, email: `${userId}@example.com` }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: '5m',
  });

describe('profile-data HTTP API', () => {
  let app: INestApplication<App>;
  const prisma = createInMemoryPrisma();
  const previousSecrets = {
    JWT_PUBLIC_KEY: process.env.JWT_PUBLIC_KEY,
    JWT_PRIVATE_KEY: process.env.JWT_PRIVATE_KEY,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  };

  beforeAll(async () => {
    // api verifies tokens and must start with the public key alone.
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    delete process.env.JWT_PRIVATE_KEY;
    delete process.env.JWT_REFRESH_SECRET;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = configureApp(
      moduleRef.createNestApplication(),
    ) as INestApplication<App>;
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    for (const [name, value] of Object.entries(previousSecrets)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  beforeEach(() => prisma.reset());

  const asUser = (userId: string) => ({
    Authorization: `Bearer ${tokenFor(userId)}`,
  });

  const createFor = (userId: string, title = 'Backend CV') =>
    request(app.getHttpServer())
      .post('/api/profile-data')
      .set(asUser(userId))
      .send({ title, content: { basics: { name: 'Jane Doe' } } })
      .expect(201);

  it('rejects requests without a token', async () => {
    await request(app.getHttpServer()).get('/api/profile-data').expect(401);
  });

  const expectRejected = (token: string) =>
    request(app.getHttpServer())
      .get('/api/profile-data')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);

  it('rejects a token signed with another private key', async () => {
    await expectRejected(
      sign(validPayload(), otherKeys.privateKey, { algorithm: 'RS256' }),
    );
  });

  it('rejects an HS256 token signed with the public key as the secret', async () => {
    await expectRejected(
      handMadeToken({ alg: 'HS256', typ: 'JWT' }, validPayload(), (input) =>
        createHmac('sha256', keys.publicKey).update(input).digest('base64url'),
      ),
    );
  });

  it('rejects an unsigned token (alg: none)', async () => {
    await expectRejected(
      handMadeToken({ alg: 'none', typ: 'JWT' }, validPayload(), () => ''),
    );
  });

  it('rejects an expired token', async () => {
    await expectRejected(
      sign(
        { ...validPayload(), exp: Math.floor(Date.now() / 1000) - 10 },
        keys.privateKey,
        { algorithm: 'RS256' },
      ),
    );
  });

  it('accepts the access token from the access_token cookie', async () => {
    await request(app.getHttpServer())
      .get('/api/profile-data')
      .set('Cookie', `access_token=${tokenFor('user-a')}`)
      .expect(200, []);
  });

  it('creates a record and returns it in the owner list', async () => {
    const { body: created } = await createFor('user-a');

    expect(created).toMatchObject({
      title: 'Backend CV',
      content: { basics: { name: 'Jane Doe' } },
      userId: 'user-a',
    });

    const { body: list } = await request(app.getHttpServer())
      .get('/api/profile-data')
      .set(asUser('user-a'))
      .expect(200);

    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(created.id);
  });

  it('rejects an invalid body', async () => {
    await request(app.getHttpServer())
      .post('/api/profile-data')
      .set(asUser('user-a'))
      .send({ title: '', content: 'not an object' })
      .expect(400);
  });

  it('rejects unknown fields instead of saving them', async () => {
    await request(app.getHttpServer())
      .post('/api/profile-data')
      .set(asUser('user-a'))
      .send({ title: 'CV', content: {}, userId: 'user-b' })
      .expect(400);
  });

  it('updates only the provided fields', async () => {
    const { body: created } = await createFor('user-a');

    const { body: updated } = await request(app.getHttpServer())
      .patch(`/api/profile-data/${created.id}`)
      .set(asUser('user-a'))
      .send({ title: 'Renamed' })
      .expect(200);

    expect(updated).toMatchObject({
      title: 'Renamed',
      content: { basics: { name: 'Jane Doe' } },
    });
  });

  it('hides records of other users', async () => {
    const { body: created } = await createFor('user-a');
    const stranger = asUser('user-b');
    const url = `/api/profile-data/${created.id}`;

    await request(app.getHttpServer())
      .get('/api/profile-data')
      .set(stranger)
      .expect(200, []);
    await request(app.getHttpServer()).get(url).set(stranger).expect(404);
    await request(app.getHttpServer())
      .patch(url)
      .set(stranger)
      .send({ title: 'Hijacked' })
      .expect(404);
    await request(app.getHttpServer()).delete(url).set(stranger).expect(404);

    await request(app.getHttpServer())
      .get(url)
      .set(asUser('user-a'))
      .expect(200);
  });

  it('deletes a record of the owner', async () => {
    const { body: created } = await createFor('user-a');
    const url = `/api/profile-data/${created.id}`;

    await request(app.getHttpServer())
      .delete(url)
      .set(asUser('user-a'))
      .expect(200);
    await request(app.getHttpServer())
      .get(url)
      .set(asUser('user-a'))
      .expect(404);
  });
});
