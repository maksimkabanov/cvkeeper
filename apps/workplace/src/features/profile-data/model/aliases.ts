/**
 * Fields other resume tools use for what JSON Resume (with the cvkeeper
 * extension `work[].keywords`) keeps under another name. On import they are
 * moved to that field instead of being dropped as unknown.
 */
const ALIASES: { section: "work" | "projects"; from: string; to: string }[] = [
  { section: "work", from: "technologies", to: "keywords" },
  { section: "projects", from: "technologies", to: "keywords" },
];

export type Renamed = { path: string; to: string };

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Strings of both lists, the first one's first, without repeats (case ignored). */
function mergeTags(first: unknown, second: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const tag of [...(Array.isArray(first) ? first : []), ...second]) {
    if (typeof tag !== "string") continue;
    const key = tag.trim().toLocaleLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(tag.trim());
  }
  return result;
}

/**
 * Moves the values of known aliases, such as `work[].technologies`, to
 * their field, merged with what is already there. Only a list of strings is
 * moved; anything else is left in place, to be dropped as an unknown field.
 * Returns the paths that were moved, so the import can report them.
 */
export function renameAliases(value: unknown): { value: unknown; renamed: Renamed[] } {
  if (!isPlainObject(value)) return { value, renamed: [] };
  const renamed: Renamed[] = [];
  const result: Record<string, unknown> = { ...value };

  for (const { section, from, to } of ALIASES) {
    const items = result[section];
    if (!Array.isArray(items)) continue;
    result[section] = items.map((item, index) => {
      if (!isPlainObject(item)) return item;
      const alias = item[from];
      if (!Array.isArray(alias) || !alias.every((tag) => typeof tag === "string")) {
        return item;
      }
      const rest = { ...item };
      delete rest[from];
      if (alias.every((tag) => tag.trim() === "")) return rest;
      if (to in rest && !Array.isArray(rest[to])) return item;
      renamed.push({ path: `${section}[${index}].${from}`, to: `${section}[${index}].${to}` });
      return { ...rest, [to]: mergeTags(rest[to], alias) };
    });
  }

  return { value: result, renamed };
}
