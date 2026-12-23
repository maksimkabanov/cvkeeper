import {
  formatDate,
  formatDuration,
  formatPeriodLength,
  formatRange,
  parseDate,
  totalMonths,
} from './dates';

describe('dates', () => {
  it.each([
    ['2022', { year: 2022, month: null }],
    ['2022-04', { year: 2022, month: 4 }],
    ['2022-04-15', { year: 2022, month: 4 }],
    ['2022-13', null],
    ['April 2022', null],
    [2022, null],
  ])('parses %j', (value, expected) => {
    expect(parseDate(value)).toEqual(expected);
  });

  it.each([
    ['2022-04', 'en', 'Apr 2022'],
    ['2022-04', 'es', 'abr 2022'],
    ['2022-04', 'fr', 'avr. 2022'],
    ['2022-04', 'pt', 'abr 2022'],
    ['2022-04', 'ru', 'апр 2022'],
    ['2011', 'en', '2011'],
  ] as const)('formats %s in %s', (date, language, expected) => {
    expect(formatDate(date, language)).toBe(expected);
  });

  it.each([
    ['2022-04', '2026-03', undefined, 'Apr 2022 - Mar 2026'],
    ['2026-03', undefined, undefined, 'Mar 2026 - Present'],
    ['2026-08', '2026-08', undefined, 'Aug 2026'],
    [undefined, '2011', undefined, '2011'],
    ['2007', undefined, { openEnded: false }, '2007'],
    [undefined, undefined, undefined, null],
  ])(
    'formats the range from %s to %s (%j)',
    (start, end, options, expected) => {
      expect(formatRange(start, end, 'en', options)).toBe(expected);
    },
  );

  it.each([
    ['whole months', [{ startDate: '2022-04', endDate: '2026-03' }], 48],
    [
      'overlaps once and no bad dates',
      [
        { startDate: '2020-01', endDate: '2020-12' },
        { startDate: '2020-07', endDate: '2021-06' },
        { startDate: 'bad' },
      ],
      18,
    ],
    ['up to the current month without an end', [{ startDate: '2026-01' }], 12],
  ])('adds up experience, counting %s', (_name, periods, expected) => {
    const now = new Date(Date.UTC(2026, 11, 12));
    expect(totalMonths(periods, now)).toBe(expected);
  });

  it.each([
    ['2021-04', '2023-06', '2 years 3 months'],
    ['2026-08', '2026-08', '1 month'],
    // Without an end it runs to the current month.
    ['2026-01', undefined, '1 year'],
    // Time still ahead is not counted.
    ['2026-07', '2027-12', '6 months'],
    ['2027-01', '2027-12', null],
    // Known only by the year, or not a period.
    ['2020', '2021', null],
    ['2020-05', '2021', null],
    ['2020', '2021-05', null],
    ['2020', undefined, null],
    [undefined, '2021-05', null],
    ['2023-06', '2021-04', null],
  ])('gives the length from %s to %s as %s', (start, end, length) => {
    const now = new Date(Date.UTC(2026, 11, 12));
    expect(formatPeriodLength(start, end, 'en', now)).toBe(length);
  });

  it.each([
    [181, 'en', '15 years 1 month'],
    [12, 'en', '1 year'],
    [24, 'es', '2 años'],
    [13, 'fr', '1 an 1 mois'],
    [26, 'pt', '2 anos 2 meses'],
    [41, 'ru', '3 года 5 месяцев'],
    [60, 'ru', '5 лет'],
    [0, 'en', null],
  ] as const)('formats %i months in %s', (months, language, expected) => {
    expect(formatDuration(months, language)).toBe(expected);
  });
});
