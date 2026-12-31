import { storableText } from '../storable-text';
import { PROFILE_DATA_TITLE_MAX_LENGTH } from './dto/profile-data.dto';

/** A number `freeTitle` added: at most two digits, so a year stays. */
const COUNTER = / \d{1,2}$/;
/** Room for a space and any number of titles a user could have. */
const COUNTER_MAX_LENGTH = 10;

const same = (text: string) => text.trim().toLowerCase();
const stemOf = (title: string) => title.trim().replace(COUNTER, '');

/** What every title `freeTitle` may have to avoid begins with. */
export const startOfNumbered = (title: string) =>
  // Without the half of an emoji cut in the middle
  storableText(
    stemOf(title).slice(0, PROFILE_DATA_TITLE_MAX_LENGTH - COUNTER_MAX_LENGTH),
  );

/** `base`, or with the first number from 2 that no taken title has: `CV 2`. */
export function freeTitle(base: string, taken: string[]): string {
  const used = new Set(taken.map(same));
  if (!used.has(same(base))) return base;
  const stem = stemOf(base);
  for (let number = 2; ; number += 1) {
    const suffix = ` ${number}`;
    const room = PROFILE_DATA_TITLE_MAX_LENGTH - suffix.length;
    const title = `${storableText(stem.slice(0, room))}${suffix}`;
    if (!used.has(same(title))) return title;
  }
}
