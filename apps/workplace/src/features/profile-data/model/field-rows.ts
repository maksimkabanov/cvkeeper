export type FieldKind = "text" | "long" | "date" | "tags" | "list";
export type FieldDef = { key: string; kind: FieldKind; full?: boolean };

/** Fields of a period, shown together on a row of their own. */
const RANGE_KEYS = new Set(["startDate", "endDate"]);

const isShort = (def: FieldDef) => !def.full && (def.kind === "text" || def.kind === "date");
const inRange = (def: FieldDef) => RANGE_KEYS.has(def.key);

/**
 * Splits fields into form rows: short fields two per row, long ones alone,
 * and start and end dates on a row of their own.
 */
export function fieldRows(fields: FieldDef[]): FieldDef[][] {
  const rows: FieldDef[][] = [];
  for (const def of fields) {
    const last = rows[rows.length - 1];
    const joins =
      last !== undefined &&
      last.length < 2 &&
      isShort(def) &&
      isShort(last[0]) &&
      inRange(def) === inRange(last[0]);
    if (joins) last.push(def);
    else rows.push([def]);
  }
  return rows;
}

export const isFullRow = (row: FieldDef[]) => !isShort(row[0]);
