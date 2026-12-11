import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { createFakePrisma } from '../test/fake-prisma';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { MailMessage, MailService } from './mail/mail.service';
import { PrismaService } from './prisma.service';

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const EMAIL = 'user@example.com';

describe('email flows over HTTP', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  let app: INestApplication<App>;
  const sent: MailMessage[] = [];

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
      .useValue(createFakePrisma().prisma)
      .overrideProvider(MailService)
      .useValue({
        send: (message: MailMessage) => {
          sent.push(message);
          return Promise.resolve();
        },
      })
      .compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    for (const name of ENV_NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  it('registers without cookies, then verifies and sets them', async () => {
    const registered = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Test User', email: EMAIL, password: 'password123' })
      .expect(201);
    expect(registered.body).toEqual({ email: EMAIL });
    expect(registered.headers['set-cookie']).toBeUndefined();

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: EMAIL, password: 'password123' })
      .expect(403);

    const code = /\b(\d{6})\b/.exec(sent[0].text)![1];
    const verified = await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ email: EMAIL, code })
      .expect(200);
    expect(String(verified.headers['set-cookie'])).toContain('access_token=');
  });

  it('rejects a malformed code with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ email: EMAIL, code: '12ab56' })
      .expect(400);
  });

  it('rejects unknown fields with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/forgot-password')
      .send({ email: EMAIL, admin: true })
      .expect(400);
  });

  it('answers forgot-password the same for an unknown email', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@example.com' })
      .expect(200);
    expect(response.body).toEqual({ success: true });
  });
});
