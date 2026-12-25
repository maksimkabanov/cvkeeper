import type { HeldPlan } from '@repo/common-auth';

/** A plan and when it ends; without `endsAt` it never does. */
export type PlanPeriod<Code extends string> = { plan: Code; endsAt?: Date };

/** The plan of now; `next` is what the account has once it ends, if not Free. */
export type HeldPlans<Code extends string> = PlanPeriod<Code> & {
  next?: PlanPeriod<Code>;
};

/**
 * Reads `AccountPlans.plans`, written by `Entitlements.setPlans`. `family` is
 * `INDIVIDUAL_PLANS` or `COMPANY_PLANS`, from the least to the best. The owner of
 * a company has the same `limitsId` as the company, so plans of both kinds may
 * stand in one row: those of the other kind are left out.
 */
export function heldPlans<Code extends string>(
  stored: unknown,
  family: Record<Code | 'FREE', unknown>,
  now = new Date(),
): HeldPlans<Code | 'FREE'> {
  const codes = Object.keys(family) as Code[];
  const isOfFamily = (code: string): code is Code =>
    Object.hasOwn(family, code);
  const plans = ((stored ?? []) as HeldPlan[]).flatMap(({ plan, endsAt }) =>
    isOfFamily(plan)
      ? [{ plan, ...(endsAt && { endsAt: new Date(endsAt) }) }]
      : [],
  );
  /** The best plan at that moment, if any. */
  const bestAt = (at: Date): PlanPeriod<Code> | undefined =>
    plans
      .filter(({ endsAt }) => !endsAt || endsAt > at)
      .sort((a, b) => codes.indexOf(b.plan) - codes.indexOf(a.plan))[0];

  const current = bestAt(now);
  if (!current) return { plan: 'FREE' };
  const next = current.endsAt && bestAt(current.endsAt);
  return { ...current, ...(next && { next }) };
}
