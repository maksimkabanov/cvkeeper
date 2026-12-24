/**
 * Loads by a key, where only the last one asked for counts: an answer to an earlier call is `undefined`, however late
 * it comes. A failure of an earlier call does not count either.
 */
export function latestOnly<Key, Value>(
  load: (key: Key) => Promise<Value>,
): (key: Key) => Promise<Value | undefined> {
  let last = 0;
  return async (key) => {
    const own = ++last;
    try {
      const value = await load(key);
      return own === last ? value : undefined;
    } catch (error) {
      if (own === last) throw error;
      return undefined;
    }
  };
}
