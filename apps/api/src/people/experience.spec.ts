import { lastUse, monthsCovered } from './experience';

const NOW = new Date('2026-06-15T00:00:00Z');
const period = (startDate: string | null, endDate: string | null = null) => ({
  startDate,
  endDate,
});

describe('monthsCovered', () => {
  it.each([
    ['both end months', [period('2024-01', '2024-12')], 12],
    ['a period that goes on', [period('2026-01-20')], 6],
    ['a planned end only until now', [period('2026-01', '2027-01')], 6],
    ['years alone as whole ones', [period('2020', '2021')], 24],
    [
      'overlapping periods once',
      [period('2020-01', '2020-12'), period('2020-07', '2021-06')],
      18,
    ],
    [
      'a period inside of another once',
      [period('2020-01', '2022-12'), period('2021-01', '2021-02')],
      36,
    ],
    [
      'periods apart without the gap',
      [period('2022-01', '2022-03'), period('2020-01', '2020-03')],
      6,
    ],
    ['nothing without a start', [period(null, '2024-01')], 0],
    ['nothing that has not begun', [period('2027-01')], 0],
    ['nothing that ends before it starts', [period('2024-05', '2023-01')], 0],
  ])('counts %s', (_, periods, months) => {
    expect(monthsCovered(periods, NOW)).toBe(months);
  });
});

describe('lastUse', () => {
  const ended = (date: string) => ({ current: false, date });
  const current = { current: true, date: null };
  it.each([
    [
      'the latest end, whatever the order',
      [period('2020', '2022-03'), period('2019', '2020-01')],
      ended('2022-03'),
    ],
    ['a year alone as it is written', [period('2020', '2022')], ended('2022')],
    [
      'a date without its day',
      [period('2020', '2022-03-15')],
      ended('2022-03'),
    ],
    ['what goes on', [period('2020', '2022'), period('2019')], current],
    ['a planned end', [period('2020', '2026-09')], current],
    ['this year, which may be over', [period('2020', '2026')], ended('2026')],
    [
      'nothing of what has not begun',
      [period('2018-01', '2019-12'), period('2026-09')],
      ended('2019-12'),
    ],
    [
      'nothing without a start',
      [period(null, '2024-01'), period(null)],
      { current: false, date: null },
    ],
  ])('tells %s', (_, periods, expected) => {
    expect(lastUse(periods, NOW)).toEqual(expected);
  });
});
