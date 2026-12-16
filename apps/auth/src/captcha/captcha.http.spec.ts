import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { createFakePrisma } from '../../test/fake-prisma';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma.service';

const ENV_NAMES = [
  'JWT_PUBLIC_KEY',
  'JWT_PRIVATE_KEY',
  'JWT_REFRESH_SECRET',
  'TURNSTILE_SITE_KEY',
  'TURNSTILE_SECRET_KEY',
];
const USER = {
  name: 'Test User',
  email: 'user@example.com',
  password: 'password123',
};

describe('sign-up captcha over HTTP', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  const send = jest.fn(() => Promise.resolve());
  let app: NestExpressApplication;
  let fetchMock: jest.SpyInstance;

  beforeAll(async () => {
    const keys = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
    process.env.TURNSTILE_SITE_KEY = 'site-key';
    process.env.TURNSTILE_SECRET_KEY = 'secret-key';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(createFakePrisma().prisma)
      .overrideProvider(MailService)
      .useValue({ send })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });

  afterAll(async () => {
    fetchMock.mockRestore();
    await app.close();
    for (const name of ENV_NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  const register = (body: object) =>
    request(app.getHttpServer()).post('/api/auth/register').send(body);

  it('gives the form the public key only', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/auth/captcha')
      .expect(200);
    expect(response.body).toEqual({ siteKey: 'site-key' });
  });

  it('creates no account and sends no email without a valid token', async () => {
    await register(USER).expect(403);

    fetchMock.mockResolvedValueOnce(
      Response.json({
        success: false,
        'error-codes': ['invalid-input-response'],
      }),
    );
    await register({ ...USER, captchaToken: 'forged' }).expect(403);
    expect(send).not.toHaveBeenCalled();
  });

  it('registers with a valid token', async () => {
    // 201, not 409: the refused attempts above left no account behind
    fetchMock.mockResolvedValueOnce(Response.json({ success: true }));
    await register({ ...USER, captchaToken: 'valid' }).expect(201);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
