import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { Response } from 'supertest';

import { PrismaService } from '../../src/prisma.service';
import { cookiesOf, PASSWORD, useAuthApp } from './auth-app';

const RUN = `e2e-end-${process.pid}-${Date.now()}`;
const NEW_PASSWORD = 'Password715';

/**
 * What ends every session must also end one that starts at the same moment. The
 * order of the requests is forced, so nothing here depends on luck.
 */
describe('ending every session (e2e)', () => {
  const prisma = new PrismaService();
  const userIds: string[] = [];
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  // The api, which is told about deleted accounts
  beforeAll(() => {
    fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() =>
        Promise.resolve(new Response(null, { status: 204 })),
      );
  });
  // Before `useAuthApp`, whose hook closes the connection
  afterAll(async () => {
    const userId = { in: userIds };
    await prisma.refreshToken.deleteMany({ where: { userId } });
    await prisma.emailCode.deleteMany({ where: { userId } });
    await prisma.accountDeletion.deleteMany({ where: { userId } });
    await prisma.account.deleteMany({ where: { id: userId } });
    fetchMock.mockRestore();
  });

  const { post, codeFor } = useAuthApp({
    override: (builder) =>
      builder.overrideProvider(PrismaService).useValue(prisma),
  });

  let count = 0;
  const newEmail = () => `${RUN}-${++count}@example.com`;
  /** An account with a confirmed email. */
  const addUser = async () => {
    const user = await prisma.account.create({
      data: {
        email: newEmail(),
        name: RUN,
        passwordHash: await bcrypt.hash(PASSWORD, 4),
        emailVerified: new Date(),
      },
    });
    userIds.push(user.id);
    return { id: user.id, email: user.email! };
  };
  const login = (email: string) => post('login', { email, password: PASSWORD });

  /** Until the request is answered or waits for a lock another one holds. */
  const answeredOrWaiting = async (request: Promise<unknown>) => {
    let answered = false;
    const done = () => (answered = true);
    void request.then(done, done);
    for (let i = 0; i < 400 && !answered; i++) {
      const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
        SELECT count(*)::int AS waiting FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      if (waiting > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    if (!answered) throw new Error('The request neither ended nor waited');
  };

  /** Stops the next session just before its tokens are made. */
  const pauseNextSession = () => {
    // Bound to nothing: the service calls it on its own instance
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const sign = JwtService.prototype.signAsync;
    let resume = () => {};
    const resumed = new Promise<void>((resolve) => (resume = resolve));
    let arrive = () => {};
    const arrived = new Promise<void>((resolve) => (arrive = resolve));
    const spy = jest
      .spyOn(JwtService.prototype, 'signAsync')
      .mockImplementationOnce(async function (
        this: JwtService,
        ...args: unknown[]
      ) {
        arrive();
        await resumed;
        return (sign as (...args: unknown[]) => Promise<string>).apply(
          this,
          args,
        );
      });
    return { arrived, resume, restore: () => spy.mockRestore() };
  };

  type Account = { email: string; cookies: string[] };
  const starts: [string, (account: Account) => PromiseLike<Response>][] = [
    ['a refresh', ({ cookies }) => post('refresh', {}, { cookies })],
    ['a sign-in', ({ email }) => login(email)],
  ];
  /** Each prepares what it needs and returns the request that ends sessions. */
  const ends: [
    string,
    (account: Account) => Promise<() => PromiseLike<Response>>,
  ][] = [
    [
      'a password change',
      ({ cookies }) =>
        Promise.resolve(() =>
          post(
            'change-password',
            { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
            { cookies },
          ),
        ),
    ],
    [
      'a password reset',
      async ({ email }) => {
        await post('forgot-password', { email }).expect(200);
        const body = { email, code: codeFor(email), password: NEW_PASSWORD };
        return () => post('reset-password', body);
      },
    ],
    [
      'an email change',
      async ({ cookies }) => {
        const body = { code: codeFor(await askEmailChange(cookies)) };
        return () => post('confirm-email-change', body, { cookies });
      },
    ],
    [
      'an account deletion',
      ({ cookies }) =>
        Promise.resolve(() =>
          post('delete-account', { password: PASSWORD }, { cookies }),
        ),
    ],
  ];
  const pairs = ends.flatMap(([end, prepare]) =>
    starts.map(([start, begin]) => ({ end, prepare, start, begin })),
  );

  it.each(pairs)(
    '$end ends the session of $start under way',
    async ({ prepare, begin }) => {
      const { id, email } = await addUser();
      // Another device than the one that ends the sessions
      const other = cookiesOf(await login(email).expect(200));
      const cookies = cookiesOf(await login(email).expect(200));
      const end = await prepare({ email, cookies });

      const paused = pauseNextSession();
      const starting = Promise.resolve(begin({ email, cookies: other }));
      await paused.arrived;
      const ending = Promise.resolve(end());
      await answeredOrWaiting(ending);
      paused.resume();
      const [started, ended] = await Promise.all([starting, ending]);
      paused.restore();

      expect(ended.status).toBe(200);
      expect(started.status).toBeLessThan(500);
      // Only the device that made the change may have a session
      const left = await prisma.refreshToken.count({
        where: { userId: id, revokedAt: null },
      });
      expect(left).toBe(cookiesOf(ended).some(isRefreshToken) ? 1 : 0);
      await post('refresh', {}, { cookies: cookiesOf(started) }).expect(401);
    },
  );

  /** Asks for a code to a new email and returns the address. */
  const askEmailChange = async (cookies: string[]) => {
    const to = newEmail();
    await post(
      'change-email',
      { newEmail: to, currentPassword: PASSWORD },
      { cookies },
    ).expect(200);
    return to;
  };

  describe('an account that changes while a request is checked', () => {
    type Case = {
      name: string;
      changed: 'password' | 'email';
      path: string;
      body: (account: Account) => object | Promise<object>;
      status: number;
    };
    const cases: Case[] = [
      {
        name: 'is not signed in to with the old password',
        changed: 'password',
        path: 'login',
        body: ({ email }) => ({ email, password: PASSWORD }),
        status: 401,
      },
      {
        name: 'does not get another password with the old one',
        changed: 'password',
        path: 'change-password',
        body: () => ({ currentPassword: PASSWORD, newPassword: 'Password936' }),
        status: 403,
      },
      {
        name: 'is not deleted with the old password',
        changed: 'password',
        path: 'delete-account',
        body: () => ({ password: PASSWORD }),
        status: 403,
      },
      {
        name: 'does not move to an email asked for with the old password',
        changed: 'password',
        path: 'confirm-email-change',
        body: async ({ cookies }) => ({
          code: codeFor(await askEmailChange(cookies)),
        }),
        status: 400,
      },
      {
        name: 'gets no code for a new email with the old password',
        changed: 'password',
        path: 'change-email',
        body: () => ({ newEmail: newEmail(), currentPassword: PASSWORD }),
        status: 429,
      },
      {
        name: 'does not get a password with a code from the old mailbox',
        changed: 'email',
        path: 'reset-password',
        body: async ({ email }) => {
          await post('forgot-password', { email }).expect(200);
          return { email, code: codeFor(email), password: NEW_PASSWORD };
        },
        status: 400,
      },
      {
        name: 'gets no reset code to the old mailbox',
        changed: 'email',
        path: 'forgot-password',
        body: ({ email }) => ({ email }),
        // The same as for any email
        status: 200,
      },
    ];

    it.each(cases)('$name', async ({ changed, path, body, status }) => {
      const { id, email } = await addUser();
      const cookies = cookiesOf(await login(email).expect(200));
      const sentBody = await body({ email, cookies });
      const codes = () => prisma.emailCode.count({ where: { userId: id } });
      const codesBefore = await codes();
      const data =
        changed === 'password'
          ? { passwordHash: await bcrypt.hash(NEW_PASSWORD, 4) }
          : { email: newEmail() };

      const request = await prisma.$transaction(async (tx) => {
        await tx.account.update({ where: { id }, data });
        const sent = Promise.resolve(post(path, sentBody, { cookies }));
        await answeredOrWaiting(sent);
        // Wrapped, or the transaction would wait for the answer
        return { sent };
      });

      expect((await request.sent).status).toBe(status);
      await expect(
        prisma.account.findUniqueOrThrow({ where: { id } }),
      ).resolves.toMatchObject({ email, ...data, deletedAt: null });
      expect(await codes()).toBe(codesBefore);
    });
  });
});

/** A cookie that sets a refresh token, not one that clears it. */
const isRefreshToken = (cookie: string) => /^refresh_token=[^;]/.test(cookie);
