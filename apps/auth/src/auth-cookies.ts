import type { CookieOptions } from 'express';

/**
 * Options shared by the `access_token` and `refresh_token` cookies. In
 * production they are `Secure`, so the browser sends them only over HTTPS
 * (browsers also accept Secure cookies on http://localhost).
 */
export function authCookieOptions(
  env: NodeJS.ProcessEnv = process.env,
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: env.NODE_ENV === 'production',
  };
}
