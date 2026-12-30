/** A text as LIKE finds it literally. Prisma does not escape what `contains` gets either. */
export const escapeLike = (text: string): string =>
  text.replace(/[\\%_]/g, '\\$&');
