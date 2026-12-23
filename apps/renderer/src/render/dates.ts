import { LABELS, type ResumeLanguage } from './labels';

/** A JSON Resume date: `YYYY`, `YYYY-MM` or `YYYY-MM-DD`. */
interface ResumeDate {
  year: number;
  /** 1–12, or `null` when only the year is known. */
  month: number | null;
}

const DATE = /^(\d{4})(?:-(\d{2}))?(?:-\d{2})?$/;

export function parseDate(value: unknown): ResumeDate | null {
  if (typeof value !== 'string') return null;
  const match = DATE.exec(value.trim());
  if (!match) return null;
  const month = match[2] === undefined ? null : Number(match[2]);
  if (month !== null && (month < 1 || month > 12)) return null;
  return { year: Number(match[1]), month };
}

export function formatDate(
  value: unknown,
  language: ResumeLanguage,
): string | null {
  const date = parseDate(value);
  if (!date) return null;
  if (date.month === null) return String(date.year);
  return `${LABELS[language].months[date.month - 1]} ${date.year}`;
}

/**
 * `Apr 2022 - Mar 2026`; `Apr 2022 - Present` without an end; the single
 * date when only one is known; `null` without dates.
 */
export function formatRange(
  start: unknown,
  end: unknown,
  language: ResumeLanguage,
  { openEnded = true }: { openEnded?: boolean } = {},
): string | null {
  const from = formatDate(start, language);
  const to = formatDate(end, language);
  if (from && to) return from === to ? from : `${from} - ${to}`;
  if (from) return openEnded ? `${from} - ${LABELS[language].present}` : from;
  return to;
}

/** Month index counted from year 0, so months can be subtracted. */
const monthIndex = (date: ResumeDate, fallbackMonth: number) =>
  date.year * 12 + (date.month ?? fallbackMonth) - 1;

/**
 * Total length of the periods, overlaps counted once, both end months
 * included (`Apr 2022 - Mar 2026` is 4 years). A period without an end lasts
 * until `now`; one without a valid start is left out.
 */
export function totalMonths(
  periods: { startDate?: unknown; endDate?: unknown }[],
  now: Date,
): number {
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const spans = periods
    .map(({ startDate, endDate }) => {
      const start = parseDate(startDate);
      if (!start) return null;
      const end = parseDate(endDate);
      const from = monthIndex(start, 1);
      const to = end ? monthIndex(end, 12) : current;
      return to >= from ? ([from, to] as const) : null;
    })
    .filter((span) => span !== null)
    .sort((a, b) => a[0] - b[0]);

  let total = 0;
  let coveredUntil = -Infinity;
  for (const [from, to] of spans) {
    const start = Math.max(from, coveredUntil + 1);
    if (to >= start) {
      total += to - start + 1;
      coveredUntil = to;
    }
  }
  return total;
}

/**
 * How long one period has lasted by `now`, `2 years 3 months`. `null` when a date is known
 * only by its year: `2020 - 2021` may be two months or two years.
 */
export function formatPeriodLength(
  startDate: unknown,
  endDate: unknown,
  language: ResumeLanguage,
  now: Date,
): string | null {
  if (parseDate(startDate)?.month == null) return null;
  if (parseDate(endDate)?.month === null) return null;
  // A planned end: the period lasts until now, as one without an end does.
  const months = Math.min(
    totalMonths([{ startDate, endDate }], now),
    totalMonths([{ startDate }], now),
  );
  return formatDuration(months, language);
}

/** `15 years 1 month`, `2 años`, `3 года 5 месяцев`. */
export function formatDuration(
  months: number,
  language: ResumeLanguage,
): string | null {
  if (months <= 0) return null;
  const labels = LABELS[language];
  const plural = new Intl.PluralRules(language);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${labels.years[plural.select(years)]}`);
  if (rest > 0) {
    parts.push(`${rest} ${labels.monthsCount[plural.select(rest)]}`);
  }
  return parts.join(' ');
}
