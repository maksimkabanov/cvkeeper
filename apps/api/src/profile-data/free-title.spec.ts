import { freeTitle, startOfNumbered } from './free-title';

describe('freeTitle', () => {
  const long = 'x'.repeat(200);
  it.each([
    ['keeps a title nobody uses', 'New profile', ['CV'], 'New profile'],
    ['adds a number', 'New profile', ['new profile '], 'New profile 2'],
    ['takes the first free one', 'Имя', ['Имя', 'имя 2', 'Имя 4'], 'Имя 3'],
    ['counts on from a number', 'CV 2', ['CV', 'CV 2'], 'CV 3'],
    ['keeps a year', 'CV 2026', ['CV 2026'], 'CV 2026 2'],
    ['stays within the limit', long, [long], `${'x'.repeat(198)} 2`],
  ])('%s', (_name, base, taken, free) => {
    expect(freeTitle(base, taken)).toBe(free);
    for (const title of [...taken.filter((one) => one !== 'CV'), free]) {
      expect(title.toLowerCase()).toMatch(
        new RegExp(`^${startOfNumbered(base).toLowerCase()}`),
      );
    }
  });
});

it('looks for alike titles without the half of an emoji', () => {
  expect(startOfNumbered(`${'x'.repeat(189)}🚀 and more`)).toBe(
    'x'.repeat(189),
  );
});
