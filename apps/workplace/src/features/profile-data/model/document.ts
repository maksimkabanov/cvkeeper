import type { JsonResume, Path } from "./types";

type Container = Record<string, unknown> | unknown[];

/** The value at `path`, or `undefined` when a step is missing. */
export function getAt(root: unknown, path: Path): unknown {
  let current = root;
  for (const part of path) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string | number, unknown>)[part];
  }
  return current;
}

/**
 * A copy of `root` with `value` at `path`. Missing steps are created: an
 * array for a numeric key, an object otherwise. Untouched branches are shared.
 */
export function setAt<T>(root: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  const current = root as unknown;
  const container: Container = Array.isArray(current)
    ? [...current]
    : current !== null && typeof current === "object"
      ? { ...(current as Record<string, unknown>) }
      : typeof head === "number"
        ? []
        : {};
  const child = (container as Record<string | number, unknown>)[head];
  (container as Record<string | number, unknown>)[head] = setAt(
    child,
    rest,
    value,
  );
  return container as T;
}

/** A copy of `items` with the item at `from` moved to `to`. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items];
  if (from < 0 || from >= result.length || to < 0 || to >= result.length) {
    return result;
  }
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}

const isBlank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "");

function clean(value: unknown, inArray: boolean): unknown {
  if (isBlank(value)) return undefined;
  if (Array.isArray(value)) {
    const items = value
      .map((item) => clean(item, true))
      .filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }
  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as object)) {
      const cleaned = clean(child, false);
      if (cleaned !== undefined) result[key] = cleaned;
    }
    // An empty section item stays, so the list keeps its shape
    return Object.keys(result).length > 0 || inArray ? result : undefined;
  }
  return value;
}

/**
 * The document as it is sent to the API: without empty strings, `null`,
 * empty arrays and empty objects. The API rejects `null` and empty values
 * of URLs, emails and dates, while a form naturally holds them.
 */
export function cleanResume(content: unknown): JsonResume {
  return (clean(content, false) ?? {}) as JsonResume;
}

/** Whether two JSON values are equal; the order of keys, which the database does not keep, is ignored. */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => key in right && sameJson(left[key], right[key]))
  );
}
