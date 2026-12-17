import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';

import { createFakePrisma } from '../../test/fake-prisma';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { EMAIL_CODE_MAX_ATTEMPTS } from '../email-codes/email-code.service';
import { MailMessage, MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma.service';

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const PASSWORD = 'password123';

describe('Email change', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );
  const { fake, prisma } = createFakePrisma();
  const sent: MailMessage[] = [];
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
        passwordHash: await bcrypt.hash(PASSWORD, 4),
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
    const cookies = cookiesOf(
      await login(email, PASSWORD, rememberMe).expect(200),
    );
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
  const mailTo = (email: string) => sent.filter(({ to }) => to === email);
  const codeFor = (email: string) =>
    /\b\d{6}\b/.exec(mailTo(email).at(-1)?.text ?? '')?.[0] ?? '';
  const wrong = (code: string) => (code === '000000' ? '111111' : '000000');
  const to = (newEmail: string, currentPassword = PASSWORD) => ({
    newEmail,
    currentPassword,
  });
  const emailOf = async (id: string) =>
    (await fake.user.findUnique({ where: { id } }))?.email;
  /** Lets the next code go out: moves the sent ones two minutes back. */
  const passCooldown = () => {
    for (const row of fake.emailCode.rows) {
      row.createdAt = new Date((row.createdAt as Date).getTime() - 120_000);
    }
  };

  it('changes the email only once the code from the new address is given', async () => {
    const user = await addUser('old@example.com');
    const here = await device('old@example.com', true);
    const there = await device('old@example.com');

    await here('change-email', to(' New@Example.com ')).expect(200);
    expect(await emailOf(user.id)).toBe('old@example.com');
    expect(mailTo('old@example.com')).toHaveLength(0);

    const answer = await here('confirm-email-change', {
      code: codeFor('new@example.com'),
    }).expect(200);

    const body = answer.body as { user: { email: string } };
    expect(body.user.email).toBe('new@example.com');
    expect(JSON.stringify(body)).not.toContain('passwordHash');
    // The old address is told
    expect(mailTo('old@example.com')).toHaveLength(1);

    // Other devices are out; this one goes on, still remembered
    await there('refresh').expect(401);
    for (const cookie of cookiesOf(answer)) expect(cookie).toContain('Max-Age');
    await here('refresh', {}, cookiesOf(answer)).expect(201);
    await login('old@example.com', PASSWORD).expect(401);
    await login('new@example.com', PASSWORD).expect(200);
  });

  it('refuses a wrong password, the same email and a taken one', async () => {
    await addUser('taken@example.com');
    await addUser('refused@example.com');
    const here = await device('refused@example.com');

    await here('change-email', to('taken@example.com', 'not-it')).expect(403);
    await here('change-email', to('Refused@example.com')).expect(400);
    await here('change-email', to('TAKEN@example.com')).expect(409);
    await here('change-email', to('not-an-email')).expect(400);
    expect(mailTo('taken@example.com')).toHaveLength(0);
  });

  it('answers 409 when the email was taken after the code was sent', async () => {
    const user = await addUser('slow@example.com');
    const here = await device('slow@example.com');
    await here('change-email', to('raced@example.com')).expect(200);
    await addUser('raced@example.com');

    await here('confirm-email-change', {
      code: codeFor('raced@example.com'),
    }).expect(409);

    expect(await emailOf(user.id)).toBe('slow@example.com');
    expect(mailTo('slow@example.com')).toHaveLength(0);
  });

  it('lets only one of two accounts have an email both asked for', async () => {
    await addUser('first@example.com');
    await addUser('second@example.com');
    const first = await device('first@example.com');
    const second = await device('second@example.com');
    await first('change-email', to('wanted@example.com')).expect(200);
    const firstCode = codeFor('wanted@example.com');
    await second('change-email', to('wanted@example.com')).expect(200);
    const secondCode = codeFor('wanted@example.com');

    await first('confirm-email-change', { code: firstCode }).expect(200);
    await second('confirm-email-change', { code: secondCode }).expect(409);
  });

  it('confirms only the address the latest code was sent to', async () => {
    const user = await addUser('typo@example.com');
    const here = await device('typo@example.com');
    await here('change-email', to('mistyped@example.com')).expect(200);
    const mistyped = codeFor('mistyped@example.com');

    // Within a minute nothing is sent, and the client is told so
    await here('change-email', to('right@example.com')).expect(429);
    expect(mailTo('right@example.com')).toHaveLength(0);

    passCooldown();
    await here('change-email', to('right@example.com')).expect(200);
    const right = codeFor('right@example.com');
    if (mistyped !== right) {
      await here('confirm-email-change', { code: mistyped }).expect(400);
    }
    await here('confirm-email-change', { code: right }).expect(200);
    expect(await emailOf(user.id)).toBe('right@example.com');
  });

  it('stops a code after too many wrong guesses', async () => {
    await addUser('guess@example.com');
    const here = await device('guess@example.com');
    await here('change-email', to('guess-new@example.com')).expect(200);
    const code = codeFor('guess-new@example.com');

    for (let i = 0; i < EMAIL_CODE_MAX_ATTEMPTS; i++) {
      await here('confirm-email-change', { code: wrong(code) }).expect(400);
    }
    await here('confirm-email-change', { code }).expect(400);
  });

  it('ends a password reset code sent to the old address', async () => {
    const user = await addUser('reset-old@example.com');
    const here = await device('reset-old@example.com');
    await here('forgot-password', { email: 'reset-old@example.com' });
    const reset = codeFor('reset-old@example.com');
    await here('change-email', to('reset-new@example.com')).expect(200);
    await here('confirm-email-change', {
      code: codeFor('reset-new@example.com'),
    }).expect(200);

    await here('reset-password', {
      email: 'reset-new@example.com',
      code: reset,
      password: 'attacker-password',
    }).expect(400);
    expect(await emailOf(user.id)).toBe('reset-new@example.com');
  });

  it('is cancelled by a change or a reset of the password', async () => {
    await addUser('cancel@example.com');
    const here = await device('cancel@example.com');
    await here('change-email', to('cancel-new@example.com')).expect(200);
    await here('change-password', {
      currentPassword: PASSWORD,
      newPassword: PASSWORD,
    }).expect(200);
    await here('confirm-email-change', {
      code: codeFor('cancel-new@example.com'),
    }).expect(400);

    passCooldown();
    await here('change-email', to('cancel-new@example.com')).expect(200);
    const code = codeFor('cancel-new@example.com');
    await here('forgot-password', { email: 'cancel@example.com' });
    await here('reset-password', {
      email: 'cancel@example.com',
      code: codeFor('cancel@example.com'),
      password: PASSWORD,
    }).expect(200);
    await here('confirm-email-change', { code }).expect(400);
  });

  it('needs a session', async () => {
    const post = (path: string, body: object) =>
      request(app.getHttpServer()).post(`/api/auth/${path}`).send(body);
    await post('change-email', to('nobody@example.com')).expect(401);
    await post('confirm-email-change', { code: '123456' }).expect(401);
  });
});
