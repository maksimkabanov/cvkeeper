import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { createFakePrisma } from '../test/fake-prisma';
import { ANSWER_TIME_FLOOR_MS } from './answer-time-floor';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from './rate-limits';
import { MailMessage, MailService } from './mail/mail.service';
import { PrismaService } from './prisma.service';

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const EMAIL = 'user@example.com';

describe('email flows over HTTP', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  let app: NestExpressApplication;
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
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    // Listening, so that tests can send requests in parallel
    await app.listen(0);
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
    const cookies = String(verified.headers['set-cookie']);
    expect(cookies).toContain('access_token=');
    expect(cookies).toContain('refresh_token=');
    expect(cookies).toContain('HttpOnly');
    // The tokens travel only in httpOnly cookies, never in the body
    expect(verified.body).toEqual({
      user: expect.objectContaining({ email: EMAIL }),
    });
    expect(JSON.stringify(verified.body)).not.toContain('Token');
  });

  it('treats the email case-insensitively', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: '  USER@Example.com', password: 'password123' })
      .expect(200);
    expect(response.body.user.email).toBe(EMAIL);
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

  describe('answer time', () => {
    /** Sends the request from an address of its own and times the answer. */
    const timed = async (route: string, body: object, ip: string) => {
      const start = performance.now();
      const { status } = await request(app.getHttpServer())
        .post(`/api/auth/${route}`)
        .set('X-Forwarded-For', ip)
        .send(body);
      return { status, ms: performance.now() - start };
    };
    // Node timers may fire up to a millisecond early
    const floor = ANSWER_TIME_FLOOR_MS - 1;
    const code = '000000';
    const password = 'wrong-password';

    it('holds every answer for any email', async () => {
      const routes: [route: string, body: object, status: number][] = [
        ['forgot-password', {}, 200],
        ['resend-verification', {}, 200],
        ['login', { password }, 401],
        ['verify-email', { code }, 400],
        ['reset-password', { code, password }, 400],
      ];
      const requests = routes.flatMap(([route, body, status]) =>
        [EMAIL, 'nobody@example.com'].map((email) => ({
          route,
          email,
          body,
          status,
        })),
      );

      // In parallel: one after another they would take the floor ten times
      const answers = await Promise.all(
        requests.map(async ({ route, email, body }) => {
          const { status, ms } = await timed(
            route,
            { email, ...body },
            '203.0.113.20',
          );
          return { route, email, status, held: ms >= floor };
        }),
      );
      expect(answers).toEqual(
        requests.map(({ route, email, status }) => ({
          route,
          email,
          status,
          held: true,
        })),
      );
    });

    it('does not hold a successful sign-in', async () => {
      const answer = await timed(
        'login',
        { email: EMAIL, password: 'password123' },
        '203.0.113.21',
      );
      expect(answer.status).toBe(200);
      expect(answer.ms).toBeLessThan(floor);
    });
  });

  // Last: it uses up the login limit of the test client's address
  it('limits sign-in attempts per client address', async () => {
    const attempt = (ip: string) =>
      request(app.getHttpServer())
        .post('/api/auth/login')
        .set('X-Forwarded-For', ip)
        .send({ email: EMAIL, password: 'wrong-password' });

    // In parallel: each failed attempt is held back by the answer time floor
    const allowed = await Promise.all(
      Array.from({ length: CREDENTIAL_ATTEMPTS_PER_WINDOW }, () =>
        attempt('203.0.113.7'),
      ),
    );
    for (const { status } of allowed) expect(status).toBe(401);
    expect((await attempt('203.0.113.7')).status).toBe(429);
    // Behind the gateway each client has its own counter
    expect((await attempt('203.0.113.8')).status).toBe(401);
  });
});
