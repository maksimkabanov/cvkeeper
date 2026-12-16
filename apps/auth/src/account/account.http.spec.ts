import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';

import { createFakePrisma } from '../../test/fake-prisma';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from '../rate-limits';
import { AccountDeliveryService } from './account-delivery.service';

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const PASSWORD = 'password123';

describe('POST /api/auth/delete-account', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  const { fake, prisma } = createFakePrisma();
  const deliver = jest.fn().mockResolvedValue(undefined);
  let app: NestExpressApplication;

  beforeAll(async () => {
    const keys = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(AccountDeliveryService)
      .useValue({ deliver })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    for (const name of ENV_NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  beforeEach(() => deliver.mockClear());

  let nextIp = 1;
  /** A verified user signed in from an address of their own. */
  const signedIn = async (email: string) => {
    const user = await fake.user.create({
      data: {
        email,
        name: 'Test User',
        passwordHash: await bcrypt.hash(PASSWORD, 4),
        emailVerified: new Date(),
      },
    });
    const ip = `203.0.113.${nextIp++}`;
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password: PASSWORD })
      .expect(200);
    const cookies = (login.headers['set-cookie'] as unknown as string[]).map(
      (cookie) => cookie.split(';')[0],
    );
    const post = (path: string, body: object = {}) =>
      request(app.getHttpServer())
        .post(`/api/auth/${path}`)
        .set('X-Forwarded-For', ip)
        .set('Cookie', cookies)
        .send(body);
    return { id: user.id, post };
  };

  it('deletes the user, their tokens and codes, and nobody else', async () => {
    const user = await signedIn('gone@example.com');
    const other = await signedIn('stays@example.com');
    await fake.emailCode.create({ data: { userId: user.id } });

    const answer = await user
      .post('delete-account', { password: PASSWORD })
      .expect(200);

    expect(answer.body).toEqual({ success: true });
    expect(String(answer.headers['set-cookie'])).toMatch(
      /access_token=;.*refresh_token=;/,
    );
    expect(fake.user.rows.map((row) => row.id)).toEqual([other.id]);
    expect(fake.refreshToken.rows.map((row) => row.userId)).toEqual([other.id]);
    expect(fake.emailCode.rows).toEqual([]);
    expect(fake.accountDeletion.rows).toEqual([
      expect.objectContaining({ userId: user.id }),
    ]);
    expect(deliver).toHaveBeenCalledWith(user.id);

    // The old cookies are worth nothing any more
    await user.post('refresh').expect(401);
    await user.post('delete-account', { password: PASSWORD }).expect(401);
  });

  it('answers 403 to a wrong password and deletes nothing', async () => {
    const user = await signedIn('careful@example.com');
    await user.post('delete-account', { password: 'not-it' }).expect(403);

    expect(fake.user.rows.some((row) => row.id === user.id)).toBe(true);
    expect(deliver).not.toHaveBeenCalled();
  });

  it('needs a session and a password', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/delete-account')
      .send({ password: PASSWORD })
      .expect(401);
    const user = await signedIn('blank@example.com');
    await user.post('delete-account').expect(400);
  });

  it('limits password guessing', async () => {
    const user = await signedIn('guessed@example.com');
    for (let i = 0; i < CREDENTIAL_ATTEMPTS_PER_WINDOW; i++) {
      await user.post('delete-account', { password: 'guess' }).expect(403);
    }
    await user.post('delete-account', { password: PASSWORD }).expect(429);
  });
});
