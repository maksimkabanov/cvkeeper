/**
 * What tells one name of a person from another: neither case nor extra spaces
 * do. Undefined when there is no name.
 */
export function nameKey(name: unknown): string | undefined {
  if (typeof name !== 'string') return undefined;
  const key = name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  return key || undefined;
}
