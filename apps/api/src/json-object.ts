/** Whether a value of a JSON document is an object: neither a list nor null. */
export const isJsonObject = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
