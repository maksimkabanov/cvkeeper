import { authCookieOptions } from './auth-cookies';

describe('authCookieOptions', () => {
  it('marks the cookies Secure in production', () => {
    expect(authCookieOptions({ NODE_ENV: 'production' })).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: true,
    });
  });

  it.each([undefined, 'development', 'test'])(
    'allows plain HTTP when NODE_ENV is %s',
    (NODE_ENV) => {
      expect(authCookieOptions({ NODE_ENV })).toMatchObject({
        httpOnly: true,
        secure: false,
      });
    },
  );
});
