import type { CookieOptions, Response } from 'express';

import type { LoginResult } from './dto/auth.dto';
import { ACCESS_TOKEN_TTL_MS, refreshTokenTtlMs } from './token-lifetimes';
import type { AuthSession } from './types';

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

/**
 * Sets the auth cookies and returns the response body. The tokens travel
 * only in httpOnly cookies, never in the body, so page scripts cannot read
 * them. With "remember me" the cookies are persistent; otherwise they are
 * session cookies (no maxAge), which the browser drops when it closes.
 */
export function sendSession(
  res: Response,
  { tokens, user, persistent }: AuthSession,
): LoginResult {
  const base = authCookieOptions();

  res.cookie(
    'access_token',
    tokens.accessToken,
    persistent ? { ...base, maxAge: ACCESS_TOKEN_TTL_MS } : base,
  );
  res.cookie(
    'refresh_token',
    tokens.refreshToken,
    persistent ? { ...base, maxAge: refreshTokenTtlMs(true) } : base,
  );

  return { user };
}
