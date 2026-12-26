import { heldPlans } from './held-plans';
import { COMPANY_PLANS, INDIVIDUAL_PLANS, type PlanLimits } from './plans';

/** Uses in 30 days, to compare limits of different periods. */
const amounts = (limits: PlanLimits): Record<string, number> =>
  Object.fromEntries(
    Object.entries(limits).map(([metric, limit]) => [
      metric,
      typeof limit === 'number' ? limit : (limit.limit * 30) / limit.days,
    ]),
  );

describe('plans', () => {
  /** Each plan of a family with the one before it. */
  const steps = (family: Record<string, PlanLimits>) => {
    const plans = Object.entries(family);
    return plans
      .slice(1)
      .map(([code, better], index) => ({ code, better, worse: plans[index] }));
  };

  it.each([...steps(INDIVIDUAL_PLANS), ...steps(COMPANY_PLANS)])(
    '$code allows nothing less than $worse.0',
    ({ better, worse }) => {
      const now = amounts(better);
      // By name: the plans do not list the limits in one order
      Object.entries(amounts(worse[1])).forEach(([metric, amount]) =>
        expect(now[metric]).toBeGreaterThanOrEqual(amount),
      );
    },
  );

  it('lets a company without a plan try everything with each employee once', () => {
    const { employees, parses, parseAttempts, aiActions, aiAttempts } =
      COMPANY_PLANS.FREE;
    // More would make a company a way to get paid work for free
    expect(parses).toEqual({ limit: employees, days: 30 });
    expect(aiActions).toEqual({ limit: employees, days: 30 });
    expect(parseAttempts.limit).toBe(employees);
    expect(aiAttempts.limit).toBe(employees);
  });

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
    expect(heldPlans(stored, INDIVIDUAL_PLANS, now)).toEqual(expected);
  });

  it('tells the plans of a company from those its owner had alone', () => {
    const stored = [
      ai(null),
      { plan: 'COMPANY_25', endsAt: later },
      { plan: 'COMPANY_100', endsAt: soon },
    ];
    expect(heldPlans(stored, COMPANY_PLANS, now)).toEqual({
      plan: 'COMPANY_100',
      endsAt: new Date(soon),
      next: { plan: 'COMPANY_25', endsAt: new Date(later) },
    });
    expect(heldPlans([ai(null)], COMPANY_PLANS, now)).toEqual({ plan: 'FREE' });
    expect(heldPlans(stored, INDIVIDUAL_PLANS, now)).toEqual({ plan: 'AI' });
  });
});
