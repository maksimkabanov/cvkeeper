export type Period = { startDate: string | null; endDate: string | null };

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
