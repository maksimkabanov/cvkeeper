import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';

import { CommonAuthModule } from '@repo/common-auth';
import { AuthModule } from '../../src/auth/auth.module';
import { RateLimitModule } from '../../src/auth/rate-limits';
import { PrismaModule } from '../../src/prisma.module';
import { configureApp } from '../../src/configure-app';
import {
  MailMessage,
  MailService,
  MailVia,
} from '../../src/auth/mail/mail.service';
import { PrismaService } from '../../src/prisma.service';
import { createFakePrisma } from './fake-prisma';

export const PASSWORD = 'Password482';

type Options = {
  /** Environment variables besides the keys. */
  env?: Record<string, string>;
  /** Replaces more providers than the database and the mail. */
  override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
};

/**
 * Starts accounts and sign-in, without the rest of the api, for the tests of one
 * `describe`, as in production
 * but with a database in memory and mail kept in a list. Test helper: imported
 * only by `*.spec.ts`.
 */
export function useAuthApp({ env = {}, override = (b) => b }: Options = {}) {
  const { fake, prisma } = createFakePrisma();
  const sent: (MailMessage & { via: MailVia })[] = [];
  /** Servers that refuse every mail, as when they are down. */
  const failing = new Set<MailVia>();
  const savedEnv = { ...process.env };
  let app: NestExpressApplication;

  beforeAll(async () => {
    const keys = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    Object.assign(process.env, {
      JWT_PUBLIC_KEY: keys.publicKey,
      JWT_PRIVATE_KEY: keys.privateKey,
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      ...env,
    });

    const send = (message: MailMessage, via: MailVia) => {
      if (failing.has(via)) return Promise.reject(new Error(`${via} down`));
      sent.push({ ...message, via });
      return Promise.resolve();
    };
    const builder = Test.createTestingModule({
      imports: [CommonAuthModule, RateLimitModule, PrismaModule, AuthModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(MailService)
      .useValue({ send });
    const moduleRef = await override(builder).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    // Listening, so that tests can send requests in parallel
    await app.listen(0);
  });

  afterAll(async () => {
    await app.close();
    process.env = savedEnv;
  });

  let lastIp = 0;
  /** A new client address: rate limits count each one apart. */
  const newIp = () => `203.0.113.${++lastIp}`;

  const post = (
    path: string,
    body: object = {},
    { ip = newIp(), cookies = [] as string[], language = 'en' } = {},
  ) =>
    request(app.getHttpServer())
      .post(`/api/auth/${path}`)
      .set('X-Forwarded-For', ip)
      .set('Accept-Language', language)
      .set(
        'Cookie',
        cookies.map((cookie) => cookie.split(';')[0]),
      )
      .send(body);

  const mailTo = (email: string) => sent.filter(({ to }) => to === email);

  return {
    fake,
    post,
    get: (path: string) =>
      request(app.getHttpServer()).get(`/api/auth/${path}`),
    app: () => app,
    /** The server, for requests the helpers do not cover. */
    server: () => app.getHttpServer(),
    mailTo,
    /** Makes a server refuse every mail, or take it again. */
    setFailing: (via: MailVia, fails: boolean) =>
      fails ? failing.add(via) : failing.delete(via),
    /** The code of the last email to the address. */
    codeFor: (email: string) =>
      /\b\d{6}\b/.exec(mailTo(email).at(-1)?.text ?? '')?.[0] ?? '',

    /** Lets the next code go out: moves the sent ones two minutes back. */
    passCooldown: () => {
      for (const row of fake.emailCode.rows) {
        row.createdAt = new Date((row.createdAt as Date).getTime() - 120_000);
      }
    },

    /** An account with `PASSWORD` and a confirmed email. */
    addUser: async (email: string) =>
      fake.account.create({
        data: {
          email,
          name: 'Test User',
          passwordHash: await bcrypt.hash(PASSWORD, 4),
          emailVerified: new Date(),
        },
      }),

    /** A company with its owner and other people of it, as the rest of the api keeps them. */
    addCompany: async (id: string, ownerId: string, others: string[] = []) => {
      await fake.organization.create({ data: { id, name: 'Acme' } });
      await fake.organizationManager.create({
        data: { userId: ownerId, organizationId: id, role: 'OWNER' },
      });
      for (const userId of [ownerId, ...others]) {
        await fake.user.create({ data: { id: userId, organizationId: id } });
      }
    },

    login: (email: string, password = PASSWORD, rememberMe = false) =>
      post('login', { email, password, rememberMe }),

    /** Signs in and returns `post` of that device, with its cookies and address. */
    device: async (email: string, rememberMe = false) => {
      const ip = newIp();
      const answer = await post(
        'login',
        { email, password: PASSWORD, rememberMe },
        { ip },
      ).expect(200);
      return (
        path: string,
        body: object = {},
        cookies = cookiesOf(answer),
        language = 'en',
      ) => post(path, body, { ip, cookies, language });
    },
  };
}

export const cookiesOf = (response: request.Response) =>
  (response.headers['set-cookie'] as unknown as string[]) ?? [];

/** A code that is not the given one. */
export const wrong = (code: string) =>
  code === '000000' ? '111111' : '000000';
