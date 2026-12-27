import { createHmac, hkdfSync } from 'crypto';

import { normalizeEmail } from './email';
import { getJwtRefreshSecret } from './refresh-secret';

/**
 * HMAC of an email, kept for a deleted account to recognize the email when it
 * signs up again, without storing the email itself. Its key is derived from
 * the refresh secret, which only this service has, so that a copy of the
 * database is not enough to test guessed emails. A new refresh secret only
 * makes the deleted accounts unrecognizable, as a new account would be anyway.
 */
export function hashEmail(email: string): string {
  const key = Buffer.from(
    hkdfSync('sha256', getJwtRefreshSecret(), '', 'cvkeeper email hash', 32),
  );
  return createHmac('sha256', key).update(normalizeEmail(email)).digest('hex');
}
