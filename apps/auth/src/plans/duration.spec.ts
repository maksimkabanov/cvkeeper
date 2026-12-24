import { addDuration } from './duration';

describe('addDuration', () => {
  it.each([
    ['2026-12-24T10:00:00.000Z', 14, 'DAY', '2027-01-07T10:00:00.000Z'],
    ['2026-12-24T10:00:00.000Z', 3, 'MONTH', '2027-03-24T10:00:00.000Z'],
    ['2027-01-31T10:00:00.000Z', 1, 'MONTH', '2027-02-28T10:00:00.000Z'],
    ['2028-02-29T23:59:59.000Z', 12, 'MONTH', '2029-02-28T23:59:59.000Z'],
  ] as const)('%s and %i %s is %s', (from, count, unit, end) => {
    expect(addDuration(new Date(from), { count, unit }).toISOString()).toBe(
      end,
    );
  });
});
