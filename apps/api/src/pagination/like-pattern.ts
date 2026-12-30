import type { Prisma } from '../generated/client';

/** A text as LIKE finds it literally. Prisma does not escape what `contains` gets either. */
export const escapeLike = (text: string): string =>
  text.replace(/[\\%_]/g, '\\$&');

/** A condition for each word of a search; all of them must hold. `found` says where the word may stand. */
export const everyWord = <T>(
  search: string | undefined,
  found: (word: Prisma.StringFilter) => T,
): T[] =>
  (search ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => found({ contains: escapeLike(word), mode: 'insensitive' }));
