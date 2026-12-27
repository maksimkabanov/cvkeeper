const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** Access tokens are short-lived; clients renew them via /api/auth/refresh. */
export const ACCESS_TOKEN_TTL_MS = 15 * MINUTE_MS;

/**
 * Refresh token lifetime without "remember me". Its cookie is a session
 * cookie, so the browser drops it on close even if the token is still valid.
 */
export const SESSION_REFRESH_TOKEN_TTL_MS = 7 * DAY_MS;

/**
 * Refresh token lifetime with "remember me". 400 days is the longest cookie
 * lifetime browsers allow; each refresh issues a new token for another 400
 * days, so the device stays signed in as long as it is used.
 */
export const PERSISTENT_REFRESH_TOKEN_TTL_MS = 400 * DAY_MS;

export function refreshTokenTtlMs(persistent: boolean): number {
  return persistent
    ? PERSISTENT_REFRESH_TOKEN_TTL_MS
    : SESSION_REFRESH_TOKEN_TTL_MS;
}
