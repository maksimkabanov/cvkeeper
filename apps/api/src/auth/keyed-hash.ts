import { createHmac, hkdfSync } from 'crypto';

import { getJwtRefreshSecret } from './refresh-secret';

/**
 * HMAC of a value that is easy to guess, such as an email or a short code, so
 * that a copy of the database is not enough to test guesses. The key is
 * derived from the refresh secret, which only this service has; `purpose`
 * gives each use a key of its own.
 */
export function keyedHash(purpose: string, value: string): string {
  const key = Buffer.from(
    hkdfSync('sha256', getJwtRefreshSecret(), '', purpose, 32),
  );
  return createHmac('sha256', key).update(value).digest('hex');
}
