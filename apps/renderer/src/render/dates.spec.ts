import {
  formatDate,
  formatDuration,
  formatRange,
  parseDate,
  totalMonths,
} from './dates';

describe('dates', () => {
  it('parses the JSON Resume date forms', () => {
    expect(parseDate('2022')).toEqual({ year: 2022, month: null });
    expect(parseDate('2022-04')).toEqual({ year: 2022, month: 4 });
    expect(parseDate('2022-04-15')).toEqual({ year: 2022, month: 4 });
    expect(parseDate('2022-13')).toBeNull();
    expect(parseDate('April 2022')).toBeNull();
    expect(parseDate(2022)).toBeNull();
  });

  it('formats dates in the resume language', () => {
    expect(formatDate('2022-04', 'en')).toBe('Apr 2022');
    expect(formatDate('2022-04', 'es')).toBe('abr 2022');
    expect(formatDate('2022-04', 'fr')).toBe('avr. 2022');
    expect(formatDate('2022-04', 'pt')).toBe('abr 2022');
    expect(formatDate('2022-04', 'ru')).toBe('апр 2022');
    expect(formatDate('2011', 'en')).toBe('2011');
  });

  it('formats ranges, open-ended ones up to the present', () => {
    expect(formatRange('2022-04', '2026-03', 'en')).toBe('Apr 2022 - Mar 2026');
    expect(formatRange('2026-03', undefined, 'en')).toBe('Mar 2026 - Present');
    expect(formatRange('2026-08', '2026-08', 'en')).toBe('Aug 2026');
    expect(formatRange(undefined, '2011', 'en')).toBe('2011');
    expect(formatRange('2007', undefined, 'en', { openEnded: false })).toBe(
      '2007',
    );
    expect(formatRange(undefined, undefined, 'en')).toBeNull();
  });

  it('adds up experience, counting overlaps once', () => {
    const now = new Date(Date.UTC(2026, 11, 12));
    expect(
      totalMonths([{ startDate: '2022-04', endDate: '2026-03' }], now),
    ).toBe(48);
    expect(
      totalMonths(
        [
          { startDate: '2020-01', endDate: '2020-12' },
          { startDate: '2020-07', endDate: '2021-06' },
          { startDate: 'bad' },
        ],
        now,
      ),
    ).toBe(18);
    // Without an end the period runs to the current month, inclusive.
    expect(totalMonths([{ startDate: '2026-01' }], now)).toBe(12);
  });

  it('formats durations with plural forms', () => {
    expect(formatDuration(181, 'en')).toBe('15 years 1 month');
    expect(formatDuration(12, 'en')).toBe('1 year');
    expect(formatDuration(24, 'es')).toBe('2 años');
    expect(formatDuration(13, 'fr')).toBe('1 an 1 mois');
    expect(formatDuration(26, 'pt')).toBe('2 anos 2 meses');
    expect(formatDuration(41, 'ru')).toBe('3 года 5 месяцев');
    expect(formatDuration(60, 'ru')).toBe('5 лет');
    expect(formatDuration(0, 'en')).toBeNull();
  });
});
