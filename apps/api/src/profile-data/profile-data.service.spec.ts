import { PROFILE_DATA_TITLE_MAX_LENGTH } from './dto/profile-data.dto';
import { copyTitle } from './profile-data.service';

/**
 * What the service does is tested over HTTP (`profile-data.http.spec.ts`) and
 * against Postgres (`test/profile-*.e2e-spec.ts`, `test/records.e2e-spec.ts`).
 */
describe('copyTitle', () => {
  it.each([
    ['a short title', 'CV', undefined, 'CV (copy)'],
    ['a title over a given limit', 'x'.repeat(20), 12, 'xxxxx (copy)'],
    [
      'a title of the greatest length',
      't'.repeat(PROFILE_DATA_TITLE_MAX_LENGTH),
      undefined,
      `${'t'.repeat(PROFILE_DATA_TITLE_MAX_LENGTH - 7)} (copy)`,
    ],
  ])('marks %s as a copy', (_name, title, limit, expected) => {
    expect(copyTitle(title, limit)).toBe(expected);
  });
});
