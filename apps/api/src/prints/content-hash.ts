import { createHash } from 'node:crypto';

/**
 * Raise it when the same request gives a PDF that looks different, as after a
 * change of a template: PDFs made before are then not given out again.
 */
export const PRINT_VERSION = 1;

/**
 * Tells whether two prints give the same PDF. The order of keys means nothing:
 * the database changes it in a saved profile.
 */
export function contentHashOf(request: unknown, now = new Date()): string {
  // The renderer writes how long a job without an end has lasted, in months
  const month = now.toISOString().slice(0, 7);
  return createHash('sha256')
    .update(JSON.stringify([PRINT_VERSION, month, request], sortKeys))
    .digest('hex');
}

const sortKeys = (_key: string, value: unknown): unknown =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
      )
    : value;
