import { cookiesOf, PASSWORD, useAuthApp, wrong } from '../../test/auth-app';
import { ANSWER_TIME_FLOOR_MS } from '../answer-time-floor';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from '../rate-limits';

describe('Sign-up and sign-in', () => {
  const { fake, post, login, addUser, mailTo, codeFor, passCooldown } =
    useAuthApp();
  const register = (email: string) =>
    post('register', { name: 'Test User', email, password: PASSWORD });
  const userOf = (email: string) =>
    fake.user.rows.find((row) => row.email === email);

  describe('register', () => {
    it('emails a code and signs in only once it is given', async () => {
      const email = 'new@example.com';
      const registered = await register(email).expect(201);
      expect(registered.body).toEqual({ email, checkSpam: false });
      expect(cookiesOf(registered)).toEqual([]);
      expect(userOf(email)?.emailVerified).toBeNull();

      const code = codeFor(email);
      await post('verify-email', { email, code: wrong(code) }).expect(400);
      const verified = await post('verify-email', { email, code }).expect(200);

      expect(userOf(email)?.emailVerified).toBeInstanceOf(Date);
      expect(cookiesOf(verified).join()).toMatch(
        /access_token=.*refresh_token=/,
      );
    });

    it('refuses a taken email in any case', async () => {
      await addUser('taken@example.com');
      await register(' Taken@Example.com ').expect(409);
    });

    it('creates one account when two requests come at once', async () => {
      const answers = await Promise.all([
        register('twice@example.com'),
        register('twice@example.com'),
      ]);
      expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
    });

    it('refuses a password shorter than 6 characters', async () => {
      await post('register', {
        name: 'Test User',
        email: 'short@example.com',
        password: '12345',
      }).expect(400);
    });
  });

  describe('verify-email', () => {
    it('does not accept a password reset code', async () => {
      const email = 'other-code@example.com';
      await register(email);
      await post('forgot-password', { email });
      await post('verify-email', { email, code: codeFor(email) }).expect(400);
    });
  });

  describe('resend-verification', () => {
    it('sends a new code, but not within a minute', async () => {
      const email = 'resend@example.com';
      await register(email);
      await post('resend-verification', { email }).expect(200);
      expect(mailTo(email)).toHaveLength(1);

      passCooldown();
      await post('resend-verification', { email }).expect(200);
      expect(mailTo(email)).toHaveLength(2);
      await post('verify-email', { email, code: codeFor(email) }).expect(200);
    });

    it('answers the same for a verified and an unknown email, without mail', async () => {
      await addUser('verified@example.com');
      for (const email of ['verified@example.com', 'nobody@example.com']) {
        const answer = await post('resend-verification', { email }).expect(200);
        expect(answer.body).toEqual({ success: true, checkSpam: false });
        expect(mailTo(email)).toHaveLength(0);
      }
    });
  });

  describe('login', () => {
    it('keeps the tokens in httpOnly cookies, out of the body', async () => {
      await addUser('login@example.com');
      const answer = await login(' Login@Example.com ').expect(200);

      expect(cookiesOf(answer)).toHaveLength(2);
      for (const cookie of cookiesOf(answer)) {
        expect(cookie).toContain('HttpOnly');
      }
      expect(Object.keys(answer.body as object)).toEqual(['user']);
      expect(JSON.stringify(answer.body)).not.toMatch(/token|password/i);
    });

    it('answers 403 with a new code to an unverified user', async () => {
      const email = 'unverified@example.com';
      await register(email);
      passCooldown();

      // A wrong password learns nothing about the email
      await login(email, 'wrong-password').expect(401);
      expect(mailTo(email)).toHaveLength(1);

      await login(email).expect(403);
      expect(mailTo(email)).toHaveLength(2);
    });

    it('refuses a malformed or unknown field', async () => {
      const body = { email: 'login@example.com', password: PASSWORD };
      await post('login', { ...body, rememberMe: 'yes' }).expect(400);
      await post('login', { ...body, admin: true }).expect(400);
    });

    it('limits attempts per client address', async () => {
      const email = 'limited@example.com';
      const attempt = (ip: string) =>
        post('login', { email, password: 'wrong-password' }, { ip });

      // In parallel: each failed attempt is held back, see below
      const allowed = await Promise.all(
        Array.from({ length: CREDENTIAL_ATTEMPTS_PER_WINDOW }, () =>
          attempt('198.51.100.1'),
        ),
      );
      for (const { status } of allowed) expect(status).toBe(401);
      await attempt('198.51.100.1').expect(429);
      await attempt('198.51.100.2').expect(401);
    });
  });

  describe('answer time', () => {
    // Node timers may fire up to a millisecond early
    const floor = ANSWER_TIME_FLOOR_MS - 1;
    const password = 'wrong-password';
    const code = '000000';

    it.each([
      ['forgot-password', {}, 200],
      ['resend-verification', {}, 200],
      ['login', { password }, 401],
      ['verify-email', { code }, 400],
      ['reset-password', { code, password }, 400],
    ])(
      'of %s does not tell whether the account exists',
      async (path, body, status) => {
        await addUser(`held-${path}@example.com`);
        await Promise.all(
          [`held-${path}@example.com`, 'nobody@example.com'].map(
            async (email) => {
              const start = performance.now();
              await post(path, { email, ...body }).expect(status);
              expect(performance.now() - start).toBeGreaterThanOrEqual(floor);
            },
          ),
        );
      },
    );
  });
});
