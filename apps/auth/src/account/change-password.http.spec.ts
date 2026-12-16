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

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const OLD = 'password123';
const NEW = 'new-password-456';

describe('POST /api/auth/change-password', () => {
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

  let nextIp = 1;
  const cookiesOf = (response: request.Response) =>
    (response.headers['set-cookie'] as unknown as string[]) ?? [];

  const addUser = async (email: string) =>
    fake.user.create({
      data: {
        email,
        name: 'Test User',
        passwordHash: await bcrypt.hash(OLD, 4),
        emailVerified: new Date(),
      },
    });

  const login = (email: string, password: string, rememberMe = false) =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', `203.0.113.${nextIp++}`)
      .send({ email, password, rememberMe });

  /** A device signed in to the account, from an address of its own. */
  const device = async (email: string, rememberMe = false) => {
    const ip = `198.51.100.${nextIp++}`;
    const cookies = cookiesOf(await login(email, OLD, rememberMe).expect(200));
    return (path: string, body: object = {}, using = cookies) =>
      request(app.getHttpServer())
        .post(`/api/auth/${path}`)
        .set('X-Forwarded-For', ip)
        .set(
          'Cookie',
          using.map((cookie) => cookie.split(';')[0]),
        )
        .send(body);
  };
  const change = { currentPassword: OLD, newPassword: NEW };

  it('changes the password, keeps this device and signs out the others', async () => {
    await addUser('change@example.com');
    const here = await device('change@example.com');
    const there = await device('change@example.com');

    const answer = await here('change-password', change).expect(200);

    expect(JSON.stringify(answer.body)).not.toContain('passwordHash');
    await there('refresh').expect(401);
    // The old token of this device is ended too, the new one works
    await here('refresh').expect(401);
    await here('refresh', {}, cookiesOf(answer)).expect(201);

    await login('change@example.com', OLD).expect(401);
    await login('change@example.com', NEW).expect(200);
  });

  it('keeps the "remember me" choice of the device', async () => {
    await addUser('remember@example.com');
    const remembered = await device('remember@example.com', true);
    const kept = await remembered('change-password', change).expect(200);
    expect(cookiesOf(kept)).toHaveLength(2);
    for (const cookie of cookiesOf(kept)) expect(cookie).toContain('Max-Age');

    await addUser('session@example.com');
    const session = await device('session@example.com');
    const dropped = await session('change-password', change).expect(200);
    expect(cookiesOf(dropped).join()).not.toContain('Max-Age');
  });

  it('answers 403 to a wrong current password and changes nothing', async () => {
    await addUser('wrong@example.com');
    const here = await device('wrong@example.com');
    await here('change-password', {
      ...change,
      currentPassword: 'not-it',
    }).expect(403);

    await here('refresh').expect(201);
    await login('wrong@example.com', OLD).expect(200);
  });

  it('needs a session and a new password long enough', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/change-password')
      .send(change)
      .expect(401);
    await addUser('short@example.com');
    const here = await device('short@example.com');
    await here('change-password', { ...change, newPassword: '12345' }).expect(
      400,
    );
  });

  it('limits password guessing', async () => {
    await addUser('guessed@example.com');
    const here = await device('guessed@example.com');
    const guess = { ...change, currentPassword: 'guess' };
    for (let i = 0; i < CREDENTIAL_ATTEMPTS_PER_WINDOW; i++) {
      await here('change-password', guess).expect(403);
    }
    await here('change-password', change).expect(429);
  });
});
