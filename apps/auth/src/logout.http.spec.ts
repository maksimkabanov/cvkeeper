import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';

import { createFakePrisma } from '../test/fake-prisma';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { PrismaService } from './prisma.service';

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const EMAIL = 'logout@example.com';
const PASSWORD = 'password123';

describe('POST /api/auth/logout', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  const { fake, prisma } = createFakePrisma();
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

  const post = (path: string, body: object, cookies: string[] = []) =>
    request(app.getHttpServer())
      .post(`/api/auth/${path}`)
      .set('Cookie', cookies)
      .send(body);

  const signIn = async () => {
    const answer = await post('login', {
      email: EMAIL,
      password: PASSWORD,
    }).expect(200);
    return (answer.headers['set-cookie'] as unknown as string[]).map(
      (cookie) => cookie.split(';')[0],
    );
  };

  beforeAll(async () => {
    await fake.user.create({
      data: {
        email: EMAIL,
        name: 'Test User',
        passwordHash: await bcrypt.hash(PASSWORD, 4),
        emailVerified: new Date(),
      },
    });
  });

  it('ends the session of the cookie and clears both cookies', async () => {
    const cookies = await signIn();

    const answer = await post('logout', {}, cookies).expect(200);

    const cleared = (
      answer.headers['set-cookie'] as unknown as string[]
    ).join();
    expect(cleared).toContain('access_token=;');
    expect(cleared).toContain('refresh_token=;');
    await post('refresh', {}, cookies).expect(401);
  });

  it('takes the token only from the cookie, never from the body', async () => {
    const cookies = await signIn();
    const refreshToken = cookies
      .find((cookie) => cookie.startsWith('refresh_token='))
      ?.slice('refresh_token='.length);
    expect(refreshToken).toBeTruthy();

    await post('logout', { refreshToken }).expect(200);

    await post('refresh', {}, cookies).expect(201);
  });
});
