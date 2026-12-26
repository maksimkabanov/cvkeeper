import type { Account } from "../../account/load-account";
import { isCompanyPlan } from "./company-plans";
import { hasPlan, type HeldPlan } from "./held-plan";

export type NewPlans = NonNullable<Account["newPlans"]>;
export type NewPlan = NewPlans[number];

/**
 * `after` is a better plan that comes first, `next` what follows if not Free; of a plan that waits it is not known.
 */
export type ShownPlan = NewPlan & { after?: HeldPlan["plan"]; next?: HeldPlan["next"] };

/**
 * The plan to tell the person about, the best of the new ones that count for them. `undefined` also while the api does not
 * know of it yet: its limits do not hold then.
 */
export function newPlanToShow(
  held: Pick<HeldPlan, "plan" | "company" | "next">,
  plans: NewPlans,
): ShownPlan | undefined {
  const plan = plans.find((each) => isCompanyPlan(each.plan) === held.company);
  if (!plan || !hasPlan(held.plan, plan.plan)) return undefined;
  return held.plan === plan.plan ? { ...plan, ...(held.next && { next: held.next }) } : { ...plan, after: held.plan };
}
