import { storable } from '../storable-text';

/**
 * The document in a file of JSON; undefined when it holds none. Nothing else is
 * checked: the client repairs it as any imported document, and saving validates.
 */
export function documentOf(file: Buffer): Record<string, unknown> | undefined {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(file));
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return undefined;
    }
    return storable(parsed) as Record<string, unknown>;
  } catch {
    // Not JSON, or nested too deeply to be a resume
    return undefined;
  }
}
