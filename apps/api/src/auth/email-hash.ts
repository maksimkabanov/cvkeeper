import { normalizeEmail } from './email';
import { keyedHash } from './keyed-hash';

/**
 * Kept for a deleted account to recognize the email when it signs up again,
 * without storing the email itself. A new refresh secret only makes the
 * deleted accounts unrecognizable, as a new account would be anyway.
 */
export function hashEmail(email: string): string {
  return keyedHash('cvkeeper email hash', normalizeEmail(email));
}
