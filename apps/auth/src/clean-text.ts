import { Transform } from 'class-transformer';

/**
 * DTO decorator for a text a person typed, before it is validated: trimmed, and
 * without the character with the code 0, which Postgres refuses in a text.
 * Never for a password: it would be changed without a word.
 */
export const CleanText = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replaceAll('\0', '').trim() : value,
  );
