import { DAY_MS } from '../../../durations';
export const WEEK_MS = 7 * DAY_MS;

/** Rows of the table, the current period included. */
const ROWS = { day: 30, week: 12 };
export const PERIODS = ['day', 'week'] as const;
export type PeriodLength = (typeof PERIODS)[number];

/** `2026-12-24`, the day of a time in UTC. */
export const dayOf = (time: Date) => time.toISOString().slice(0, 10);

/** The first day of the period a time is in. Weeks start on Monday. */
export function periodOf(time: Date, by: PeriodLength): string {
  const day = new Date(dayOf(time));
  const sinceMonday = (day.getUTCDay() + 6) % 7;
  return by === 'day'
    ? dayOf(day)
    : dayOf(new Date(day.getTime() - sinceMonday * DAY_MS));
}

/** The first days of the last periods, newest first. */
export function lastPeriods(now: Date, by: PeriodLength): string[] {
  const length = by === 'day' ? DAY_MS : WEEK_MS;
  const current = new Date(periodOf(now, by)).getTime();
  return Array.from({ length: ROWS[by] }, (_, back) =>
    dayOf(new Date(current - back * length)),
  );
}

/** When a period is over. */
export const endOf = (period: string, by: PeriodLength) =>
  new Date(new Date(period).getTime() + (by === 'day' ? DAY_MS : WEEK_MS));
