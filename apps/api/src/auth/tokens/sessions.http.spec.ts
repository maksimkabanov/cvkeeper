import { JwtService } from '@nestjs/jwt';
import type { Response } from 'supertest';

import { USER_REQUESTS_PER_WINDOW } from '@repo/common-auth';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';

const DAY_S = 24 * 60 * 60;

/** How long the refresh token of an answer is valid. */
function refreshTokenDays(answer: Response) {
  const cookie = cookiesOf(answer).find((c) => c.startsWith('refresh_token='));
  const token = cookie!.split(';')[0].slice('refresh_token='.length);
  const { iat, exp } = new JwtService({}).decode<{ iat: number; exp: number }>(
    token,
  );
  return (exp - iat) / DAY_S;
}

describe('Sessions', () => {
  const { post, login, device, addUser, codeFor } = useAuthApp();

  describe('remember me', () => {
    it('keeps the cookies and a 400-day token, also after a refresh', async () => {
      await addUser('remember@example.com');
      const signedIn = await login('remember@example.com', PASSWORD, true);
      const refreshed = await post(
        'refresh',
        {},
        { cookies: cookiesOf(signedIn) },
      ).expect(201);

      for (const answer of [signedIn, refreshed]) {
        expect(refreshTokenDays(answer)).toBe(400);
        const [access, refresh] = cookiesOf(answer);
        expect(access).toContain(`Max-Age=${15 * 60};`);
        expect(refresh).toContain(`Max-Age=${400 * DAY_S};`);
      }
    });

    it('without it the cookies end with the browser, the token in 7 days', async () => {
      await addUser('session@example.com');
      const signedIn = await login('session@example.com');
      const refreshed = await post(
        'refresh',
        {},
        { cookies: cookiesOf(signedIn) },
      ).expect(201);

      for (const answer of [signedIn, refreshed]) {
        expect(refreshTokenDays(answer)).toBe(7);
        expect(cookiesOf(answer).join()).not.toMatch(/Max-Age|Expires/);
      }
    });

    it('is applied when a new email is confirmed', async () => {
      const email = 'new@example.com';
      await post('register', { name: 'Test User', email, password: PASSWORD });
      const answer = await post('verify-email', {
        email,
        code: codeFor(email),
        rememberMe: true,
      }).expect(200);
      expect(refreshTokenDays(answer)).toBe(400);
    });
  });

  it('a refresh token works once, also for two requests at a time', async () => {
    await addUser('refresh@example.com');
    const here = await device('refresh@example.com');

    const answers = await Promise.all([here('refresh'), here('refresh')]);
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 401]);
    await here('refresh').expect(401);
  });

  it('logout ends the session and clears both cookies', async () => {
    await addUser('logout@example.com');
    const here = await device('logout@example.com');

    const answer = await here('logout').expect(200);

    expect(cookiesOf(answer).join()).toMatch(/access_token=;.*refresh_token=;/);
    await here('refresh').expect(401);
  });
});

describe('Requests of a signed-in user', () => {
  const { get, login, addUser, fake } = useAuthApp();

  it('tells only an admin about being one', async () => {
    const user = await addUser('role@example.com');
    const cookies = cookiesOf(
      await login('role@example.com', PASSWORD).expect(200),
    );
    const me = async () =>
      (await get('me').set('Cookie', cookies).expect(200)).body as object;

    expect(Object.keys(await me()).sort()).toEqual([
      'createdAt',
      'email',
      'emailVerified',
      'id',
      'name',
      'updatedAt',
    ]);

    fake.account.rows.find((row) => row.id === user.id)!.role = 'ADMIN';
    const admin = await me();
    expect(admin).toMatchObject({ admin: true });
    expect(admin).not.toHaveProperty('role');
  });

  it('are limited per user, with the seconds to wait', async () => {
    await addUser('busy@example.com');
    await addUser('calm@example.com');
    const busy = cookiesOf(await login('busy@example.com'));
    const calm = cookiesOf(await login('calm@example.com'));

    for (let i = 0; i < USER_REQUESTS_PER_WINDOW; i++) {
      await get('me').set('Cookie', busy).expect(200);
    }
    const refused = await get('me').set('Cookie', busy).expect(429);
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
    await get('me').set('Cookie', calm).expect(200);
  });
});
