type Period = { startDate: string | null; endDate: string | null };

const DATE = /^(\d{4})(?:-(\d{2}))?/;

/** Months since year 0; a year alone stands for its first or last month. */
function monthOf(date: string | null, ofYear: number): number | undefined {
  const match = DATE.exec(date ?? '');
  if (!match) return undefined;
  return Number(match[1]) * 12 + (match[2] ? Number(match[2]) : ofYear) - 1;
}

/**
 * How many months the periods cover until `now`, overlapping ones counted once
 * and both end months included, as the renderer counts the experience in a
 * resume. A period without an end goes on; one without a start counts nothing.
 */
export function monthsCovered(periods: readonly Period[], now: Date): number {
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const spans = periods
    .flatMap(({ startDate, endDate }) => {
      const from = monthOf(startDate, 1);
      if (from === undefined) return [];
      return [{ from, to: Math.min(monthOf(endDate, 12) ?? current, current) }];
    })
    .sort((a, b) => a.from - b.from);
  let months = 0;
  let next = -Infinity;
  for (const { from, to } of spans) {
    const start = Math.max(from, next);
    if (to < start) continue;
    months += to - start + 1;
    next = to + 1;
  }
  return months;
}

/**
 * When something was used last, as the resume writes it ("2022" or "2022-03").
 * What goes on is `current`. As above, a period without a start does not count,
 * nor one that has not begun.
 */
export function lastUse(
  periods: readonly Period[],
  now: Date,
): { current: boolean; date: string | null } {
  const present = now.getUTCFullYear() * 12 + now.getUTCMonth();
  let date: string | null = null;
  let latest = -Infinity;
  for (const { startDate, endDate } of periods) {
    const start = monthOf(startDate, 1);
    if (start === undefined || start > present) continue;
    const end = monthOf(endDate, 12);
    // A year alone may be over or not: only a later one is sure to go on
    if (end === undefined || (monthOf(endDate, 1) ?? 0) > present) {
      return { current: true, date: null };
    }
    if (end > latest) {
      latest = end;
      date = DATE.exec(endDate ?? '')?.[0] ?? null;
    }
  }
  return { current: false, date };
}
