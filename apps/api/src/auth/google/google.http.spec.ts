import { JwtService } from '@nestjs/jwt';
import request from 'supertest';

import {
  cookiesOf,
  PASSWORD,
  useAuthApp,
  wrong,
} from '../../../test/auth/auth-app';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from '../rate-limits';

const CLIENT_ID = 'client-id.apps.googleusercontent.com';
const CALLBACK = 'https://stack.example.com/api/auth/google/callback';
const BACK = '/workplace/login?google=';

describe('sign-in with Google over HTTP', () => {
  const app = useAuthApp({
    env: {
      GOOGLE_CLIENT_ID: CLIENT_ID,
      GOOGLE_CLIENT_SECRET: 'client-secret',
      SITE_URL: 'https://stack.example.com/',
    },
  });
  const { fake, post, addUser, codeFor } = app;
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  beforeEach(() => fetchMock.mockReset());
  afterAll(() => fetchMock.mockRestore());

  let lastIp = 0;
  const open = (path: string, cookies: string[] = [], ip?: string) =>
    request(app.server())
      .get(`/api/auth/${path}`)
      .set('X-Forwarded-For', ip ?? `198.51.100.${++lastIp}`)
      .set(
        'Cookie',
        cookies.map((cookie) => cookie.split(';')[0]),
      );

  /** Presses the button: what goes to Google, and the cookie the browser keeps. */
  const start = async (query = '') => {
    const answer = await open(`google${query}`).expect(302);
    const url = new URL(answer.headers.location);
    return { url, sent: url.searchParams, cookies: cookiesOf(answer) };
  };

  const answerOf = (claims: object) =>
    Response.json({
      access_token: 'not-kept',
      token_type: 'Bearer',
      id_token: new JwtService().sign(claims, {
        algorithm: 'RS256',
        privateKey: process.env.JWT_PRIVATE_KEY,
      }),
    });

  /** The whole way through Google, which says `claims` of the person. */
  const signIn = async (claims: object, query = '') => {
    const { sent, cookies } = await start(query);
    fetchMock.mockResolvedValueOnce(
      answerOf({
        iss: 'https://accounts.google.com',
        aud: CLIENT_ID,
        exp: Math.floor(Date.now() / 1000) + 3600,
        nonce: sent.get('nonce'),
        email_verified: true,
        name: 'Ada Google',
        ...claims,
      }),
    );
    return open(
      `google/callback?code=the-code&state=${sent.get('state')}`,
      cookies,
    ).expect(302);
  };
  const sessionOf = (answer: request.Response) =>
    cookiesOf(answer).filter((cookie) =>
      /^(access|refresh)_token=/.test(cookie),
    );
  const meOf = async (answer: request.Response) =>
    (await open('me', sessionOf(answer)).expect(200)).body as {
      id: string;
      name: string;
      email: string;
      noPassword?: true;
    };
  const rowOf = (email: string) =>
    fake.account.rows.find((row) => row.email === email);

  it('offers the button', async () => {
    const { body } = await open('sign-in-options').expect(200);
    expect(body).toEqual({ google: true });
  });

  it('asks Google for the identity only, with an attempt bound to the browser', async () => {
    const { url, sent, cookies } = await start();
    expect(url.origin + url.pathname).toBe(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );
    expect(sent.get('scope')).toBe('openid email profile');
    expect(sent.get('redirect_uri')).toBe(CALLBACK);
    expect(sent.get('code_challenge_method')).toBe('S256');
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(/HttpOnly/);
    expect(cookies[0]).toMatch(/SameSite=Lax/);
    expect((await start()).sent.get('state')).not.toBe(sent.get('state'));
  });

  it('makes an account without a password, and finds it again by the id of Google', async () => {
    const first = await signIn({ sub: 'new', email: 'New@Gmail.com' });
    expect(first.headers.location).toBe(`${BACK}done`);
    const account = await meOf(first);
    expect(account).toMatchObject({
      name: 'Ada Google',
      email: 'new@gmail.com',
      google: true,
      noPassword: true,
    });
    const [address, { body }] = fetchMock.mock.calls[0] as [
      string,
      { body: URLSearchParams },
    ];
    expect(address).toBe('https://oauth2.googleapis.com/token');
    expect(Object.fromEntries(body)).toMatchObject({
      grant_type: 'authorization_code',
      code: 'the-code',
      redirect_uri: CALLBACK,
      client_id: CLIENT_ID,
      client_secret: 'client-secret',
      code_verifier: expect.any(String) as string,
    });

    // Google gives an address another name, or the person takes another one
    const again = await signIn({ sub: 'new', email: 'renamed@gmail.com' });
    expect((await meOf(again)).id).toBe(account.id);
    expect(rowOf('renamed@gmail.com')).toBeUndefined();
  });

  it.each([
    ['', false],
    ['?remember=true', true],
  ])('keeps the choice "remember me": %j', async (query, persistent) => {
    const claims = { sub: 'remember', email: 'remember@gmail.com' };
    const cookies = sessionOf(await signIn(claims, query));
    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) {
      expect(cookie.includes('Max-Age')).toBe(persistent);
    }
  });

  it('connects a confirmed account of the email, which keeps its password', async () => {
    const { id } = await addUser('known@gmail.com');
    const account = await meOf(
      await signIn({ sub: 'known', email: 'known@gmail.com' }),
    );
    expect(account).toMatchObject({ id, name: 'Test User' });
    expect(account.noPassword).toBeUndefined();
    await app.login('known@gmail.com').expect(200);
  });

  it('leaves nothing to who signed up with the email of another person', async () => {
    const email = 'victim@gmail.com';
    await post('register', {
      name: 'Attacker',
      email,
      password: PASSWORD,
    }).expect(201);
    const code = codeFor(email);

    const account = await meOf(await signIn({ sub: 'victim', email }));

    expect(account).toMatchObject({ name: 'Ada Google', noPassword: true });
    await app.login(email).expect(401);
    await post('verify-email', { email, code }).expect(400);
  });

  it.each([
    ['of another provider', { email_verified: true }],
    ['of Workspace that is not confirmed', { email_verified: false, hd: 'x' }],
  ])('takes no account by an email %s', async (_case, claims) => {
    const email = 'person@example.com';
    if (!rowOf(email)) await addUser(email);
    const answer = await signIn({ sub: 'stranger', email, ...claims });
    expect(answer.headers.location).toBe(`${BACK}email`);
    expect(sessionOf(answer)).toEqual([]);
    expect(rowOf(email)?.googleSub).toBeNull();
  });

  it.each([
    { sub: 'worker', email: 'w@corp.com', hd: 'corp.com' },
    { sub: 'german', email: 'g@googlemail.com' },
  ])('takes an email Google runs: %j', async (claims) => {
    expect((await meOf(await signIn(claims))).email).toBe(claims.email);
  });

  it('lets the account of Google in no more once it is disconnected', async () => {
    const email = 'left@corp.com';
    const claims = { sub: 'left', email, hd: 'corp.com' };
    const { id } = await addUser(email);
    const there = sessionOf(await signIn(claims));
    const here = await app.device(email);

    await here('disconnect-google', { currentPassword: 'Wrong482x' }).expect(
      403,
    );
    const answer = await here('disconnect-google', {
      currentPassword: PASSWORD,
    }).expect(200);

    expect(await meOf(answer)).toMatchObject({ id, email });
    expect(await meOf(answer)).not.toHaveProperty('google');
    await post('refresh', {}, { cookies: there }).expect(401);
    // The account has moved to a mailbox of the person's own
    await fake.account.update({
      where: { id },
      data: { email: 'own@example.com' },
    });
    expect((await meOf(await signIn(claims))).id).not.toBe(id);
  });

  it('does not touch an account a company made', async () => {
    const { id } = await addUser('employee@gmail.com');
    await fake.account.update({ where: { id }, data: { companyId: 'acme' } });
    const answer = await signIn({ sub: 'emp', email: 'employee@gmail.com' });
    expect(answer.headers.location).toBe(`${BACK}company`);
    expect(sessionOf(answer)).toEqual([]);
    expect(rowOf('employee@gmail.com')?.googleSub).toBeNull();
  });

  it('gives no account away to a later holder of its address', async () => {
    const claims = { email: 'desk@corp.com', hd: 'corp.com' };
    await signIn({ sub: 'first-holder', ...claims });
    const answer = await signIn({ sub: 'second-holder', ...claims });
    expect(answer.headers.location).toBe(`${BACK}other`);
    expect(sessionOf(answer)).toEqual([]);
  });

  it('sets a password by a code, which then changes the email and deletes the account', async () => {
    const email = 'later@gmail.com';
    const claims = { sub: 'later', email };
    const { id } = await meOf(await signIn(claims));
    await post('forgot-password', { email }).expect(200);
    await post('reset-password', {
      email,
      code: codeFor(email),
      password: PASSWORD,
    }).expect(200);

    // Google still leads to the account after its email has changed
    const device = await app.device(email);
    const newEmail = 'moved@example.com';
    await device('change-email', {
      newEmail,
      currentPassword: PASSWORD,
    }).expect(200);
    const code = codeFor(newEmail);
    await device('confirm-email-change', { code }).expect(200);
    const moved = await signIn(claims);
    expect(await meOf(moved)).toMatchObject({ id, email: newEmail });

    await post(
      'delete-account',
      { password: PASSWORD },
      { cookies: sessionOf(moved) },
    ).expect(200);
    const anew = await meOf(await signIn(claims));
    expect(anew.id).not.toBe(id);
  });

  it('goes on with the limits and the block of a deleted account', async () => {
    const claims = { sub: 'back', email: 'back@gmail.com' };
    const { id } = await addUser('back@gmail.com');
    const sharingBlockedAt = new Date();
    await fake.account.update({ where: { id }, data: { sharingBlockedAt } });
    const device = await app.device('back@gmail.com');
    await device('delete-account', { password: PASSWORD }).expect(200);

    await signIn(claims);
    expect(rowOf('back@gmail.com')).toMatchObject({
      limitsId: id,
      sharingBlockedAt,
    });
  });

  it.each([
    ['another issuer', { iss: 'https://evil.example.com' }],
    ['a token for another app', { aud: 'another-client' }],
    ['a token that has expired', { exp: 1 }],
    ['a token of another attempt', { nonce: 'another' }],
    ['no id of the person', { sub: undefined }],
  ])('refuses %s', async (_case, claims) => {
    const email = 'forged@gmail.com';
    const answer = await signIn({ sub: 'forged', email, ...claims });
    expect(answer.headers.location).toBe(`${BACK}failed`);
    expect(rowOf(email)).toBeUndefined();
  });

  it('takes no answer to the attempt of another browser', async () => {
    const { sent } = await start();
    const { cookies } = await start();
    const path = `google/callback?code=c&state=${sent.get('state')}`;
    for (const browser of [cookies, []]) {
      const answer = await open(path, browser).expect(302);
      expect(answer.headers.location).toBe(`${BACK}failed`);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('comes back to the form when the person or Google refuses', async () => {
    const { sent, cookies } = await start();
    const state = sent.get('state');
    const cancelled = await open(
      `google/callback?error=access_denied&state=${state}`,
      cookies,
    );
    expect(cancelled.headers.location).toBe(`${BACK}cancelled`);

    fetchMock.mockResolvedValueOnce(
      Response.json({ error: 'invalid_grant' }, { status: 400 }),
    );
    const used = await open(`google/callback?code=c&state=${state}`, cookies);
    expect(used.headers.location).toBe(`${BACK}failed`);
  });

  it('comes back to the form when Google does not answer', async () => {
    const { sent, cookies } = await start();
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    const path = `google/callback?code=c&state=${sent.get('state')}`;
    const answer = await open(path, cookies).expect(302);
    expect(answer.headers.location).toBe(`${BACK}failed`);
  });

  it('comes back to the form over the rate limit too', async () => {
    const ip = '198.51.100.250';
    for (let i = 0; i < CREDENTIAL_ATTEMPTS_PER_WINDOW; i++) {
      await open('google', [], ip).expect(302);
    }
    const answer = await open('google', [], ip).expect(302);
    expect(answer.headers.location).toBe(`${BACK}busy`);
  });

  it('lets no wrong password in to an account without one', async () => {
    const email = 'plain@gmail.com';
    const cookies = sessionOf(await signIn({ sub: 'plain', email }));
    await app.login(email).expect(401);
    await post('delete-account', { password: PASSWORD }, { cookies }).expect(
      403,
    );
    await post('forgot-password', { email }).expect(200);
    await post('reset-password', {
      email,
      code: wrong(codeFor(email)),
      password: PASSWORD,
    }).expect(400);
  });
});

describe('sign-in with Google without a key', () => {
  const { server } = useAuthApp({
    env: { GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' },
  });

  it('offers no button and leads nowhere', async () => {
    const options = await request(server()).get('/api/auth/sign-in-options');
    expect(options.body).toEqual({ google: false });
    const answer = await request(server()).get('/api/auth/google').expect(302);
    expect(answer.headers.location).toBe(`${BACK}failed`);
  });
});
