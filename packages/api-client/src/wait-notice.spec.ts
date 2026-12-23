import { describe, expect, it } from 'vitest';
import { nextNotice } from './wait-notice';

describe('nextNotice', () => {
  it.each([
    ['nothing in the first seconds', undefined, 1, 300, undefined],
    ['nothing in a short wait', undefined, 4, 6, undefined],
    ['a longer wait', undefined, 4, 7, 0],
    ['a wait that turned out longer', undefined, 11, 0, 0],
    ['minutes, rounded up', undefined, 3, 61, 2],
    ['a minute', undefined, 3, 60, 1],
    ['a shorter time', 5, 20, 100, 2],
    ['no longer time than before', 2, 20, 600, 2],
    ['the notice until the end', 1, 0, 1, 0],
  ])('tells %s', (_what, shown, waited, left, notice) => {
    expect(nextNotice(shown, { waited, left })).toBe(notice);
  });
});
