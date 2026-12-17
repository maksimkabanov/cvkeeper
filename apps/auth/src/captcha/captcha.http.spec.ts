import { PASSWORD, useAuthApp } from '../../test/auth-app';

const USER = {
  name: 'Test User',
  email: 'user@example.com',
  password: PASSWORD,
};

describe('sign-up captcha over HTTP', () => {
  const { get, post, mailTo } = useAuthApp({
    env: {
      TURNSTILE_SITE_KEY: 'site-key',
      TURNSTILE_SECRET_KEY: 'secret-key',
    },
  });
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  afterAll(() => fetchMock.mockRestore());

  const register = (body: object) => post('register', body);

  it('gives the form the public key only', async () => {
    const response = await get('captcha').expect(200);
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
    expect(mailTo(USER.email)).toHaveLength(0);
  });

  it('registers with a valid token', async () => {
    // 201, not 409: the refused attempts above left no account behind
    fetchMock.mockResolvedValueOnce(Response.json({ success: true }));
    await register({ ...USER, captchaToken: 'valid' }).expect(201);
    expect(mailTo(USER.email)).toHaveLength(1);
  });
});
