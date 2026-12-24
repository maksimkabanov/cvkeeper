import { heldPlans } from './held-plans';
import {
  COMPANY_PLANS,
  INDIVIDUAL_PLANS,
  PLAN_CODES,
  type PlanLimits,
} from './plans';

/** Uses in 30 days, to compare limits of different periods. */
const amounts = (limits: PlanLimits) =>
  Object.values(limits).map((limit) =>
    typeof limit === 'number' ? limit : (limit.limit * 30) / limit.days,
  );

describe('plans', () => {
  it.each(PLAN_CODES.slice(1).map((code, index) => [code, PLAN_CODES[index]]))(
    '%s allows nothing less than %s',
    (better, worse) => {
      const least = amounts(INDIVIDUAL_PLANS[worse]);
      amounts(INDIVIDUAL_PLANS[better]).forEach((amount, index) =>
        expect(amount).toBeGreaterThanOrEqual(least[index]),
      );
    },
  );

  it('fits a company of 60 into the middle plan', () => {
    const { employees, profiles } = COMPANY_PLANS.COMPANY_100;
    expect(COMPANY_PLANS.COMPANY_25.employees).toBeLessThan(60);
    expect(employees).toBeGreaterThan(60 * 1.5);
    expect(profiles / employees).toBeGreaterThanOrEqual(5);
  });
});

describe('heldPlans', () => {
  const now = new Date('2026-12-24T10:00:00.000Z');
  const soon = '2027-01-10T00:00:00.000Z';
  const later = '2027-02-10T00:00:00.000Z';
  const past = '2026-12-24T10:00:00.000Z';
  const plus = (endsAt: string | null) => ({ plan: 'PLUS', endsAt });
  const ai = (endsAt: string | null) => ({ plan: 'AI', endsAt });

  it.each([
    ['nothing known', undefined, { plan: 'FREE' }],
    ['one that ended this moment', [plus(past)], { plan: 'FREE' }],
    ['one without an end', [plus(null)], { plan: 'PLUS' }],
    [
      'a plan of a company',
      [{ plan: 'COMPANY_25', endsAt: null }],
      { plan: 'FREE' },
    ],
    [
      'the best of two, with the other after it',
      [plus(null), ai(soon)],
      { plan: 'AI', endsAt: new Date(soon), next: { plan: 'PLUS' } },
    ],
    [
      'the best of two, which outlasts the other',
      [ai(later), plus(soon)],
      { plan: 'AI', endsAt: new Date(later) },
    ],
    [
      'the other, once the best has ended',
      [ai(past), plus(later)],
      { plan: 'PLUS', endsAt: new Date(later) },
    ],
  ])('takes %s', (_, stored, expected) => {
    expect(heldPlans(stored, now)).toEqual(expected);
  });
});
