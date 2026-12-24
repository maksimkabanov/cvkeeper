/**
 * Keys of the items of a list after it changed. An item keeps its key while it is the same object or text;
 * those that are left were edited, and keep their keys in the order they stand. Only what is more than before
 * gets a key from `newKey`.
 */
export function followKeys(
  before: readonly unknown[],
  after: readonly unknown[],
  keys: readonly string[],
  newKey: () => string,
): string[] {
  const free = new Set(before.keys());
  const take = (index: number | undefined) => {
    if (index === undefined) return undefined;
    free.delete(index);
    return keys[index];
  };
  // In its place first: equal texts must not swap their keys
  const next = after.map((item, index) =>
    index < before.length && before[index] === item ? take(index) : undefined,
  );
  after.forEach((item, index) => {
    next[index] ??= take([...free].find((place) => before[place] === item));
  });
  return next.map((key) => key ?? take([...free][0]) ?? newKey());
}
