import type { ArgumentMetadata, PipeTransform } from '@nestjs/common';

/** NUL, and the halves of characters made of two, such as an emoji cut in the middle. */
const UNSTORABLE = /[\0\p{Cs}]/gu;

/** A text without the characters Postgres refuses in a `text` or a `jsonb` column. */
export const storableText = (text: string): string =>
  text.replace(UNSTORABLE, '');

/** The same for every text of a JSON value, at any depth. */
export function storable(value: unknown): unknown {
  if (typeof value === 'string') return storableText(value);
  if (Array.isArray(value)) return value.map(storable);
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, storable(item)]),
    );
  }
  return value;
}

const PASSWORD_FIELD = /password$/i;

/**
 * A body without what cannot be stored, but for its passwords: these are only
 * hashed, and one that changed without a word would no longer fit its hash.
 */
function storableBody(body: unknown): unknown {
  const cleaned = storable(body);
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return cleaned;
  }
  const passwords = Object.entries(body).filter(([key]) =>
    PASSWORD_FIELD.test(key),
  );
  return { ...(cleaned as object), ...Object.fromEntries(passwords) };
}

/**
 * Leaves the characters the database refuses out of what a client sends.
 * They come with files made by other programs and show nothing, so a user
 * could not find what keeps a resume from being saved.
 */
export class StorableTextPipe implements PipeTransform {
  transform(value: unknown, { type }: ArgumentMetadata): unknown {
    // `custom` is what our own decorators give, and uploaded files
    return type === 'custom' ? value : storableBody(value);
  }
}
