import type { HeldPlan } from '@repo/common-auth';
import { INDIVIDUAL_PLANS, PLAN_CODES, PlanCode } from './plans';

/** A plan and when it ends; without `endsAt` it never does. */
export type PlanPeriod = { plan: PlanCode; endsAt?: Date };

/** The plan of now; `next` is what the account has once it ends, if not Free. */
export type HeldPlans = PlanPeriod & { next?: PlanPeriod };

/** Leaves out what is not a plan of a person, such as one of a company. */
const isIndividual = (code: string): code is PlanCode =>
  Object.hasOwn(INDIVIDUAL_PLANS, code);

/** The best plan at that moment, if any. */
function bestAt(plans: PlanPeriod[], at: Date): PlanPeriod | undefined {
  return plans
    .filter(({ endsAt }) => !endsAt || endsAt > at)
    .sort((a, b) => PLAN_CODES.indexOf(b.plan) - PLAN_CODES.indexOf(a.plan))[0];
}

/** Reads `AccountPlans.plans`, written by `Entitlements.setPlans`. */
export function heldPlans(stored: unknown, now = new Date()): HeldPlans {
  const plans = ((stored ?? []) as HeldPlan[]).flatMap(({ plan, endsAt }) =>
    isIndividual(plan)
      ? [{ plan, ...(endsAt && { endsAt: new Date(endsAt) }) }]
      : [],
  );
  const current = bestAt(plans, now);
  if (!current) return { plan: 'FREE' };
  const next = current.endsAt && bestAt(plans, current.endsAt);
  return { ...current, ...(next && { next }) };
}
