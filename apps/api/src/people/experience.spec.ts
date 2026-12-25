import { monthsCovered } from './experience';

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
