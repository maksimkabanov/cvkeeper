import { Transform } from 'class-transformer';

/**
 * Canonical form of an email: trimmed and lower-cased, so `User@Mail.com`
 * and `user@mail.com` are one account. Stored and looked up only in this form.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** DTO decorator: normalizes an email before it is validated. */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  );
