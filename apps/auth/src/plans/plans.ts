import { PlanCode } from '../generated/client';

/**
 * Prices of a month with VAT, in euro cents, in the order the plans are shown.
 * What the plans promise is written in the texts of the workplace (`plans`) and
 * in the questions of the site: change them together.
 */
export const PLANS: { plan: PlanCode; priceCents: number }[] = [
  { plan: PlanCode.PLUS, priceCents: 399 },
  { plan: PlanCode.AI, priceCents: 1199 },
];

export const priceOf = (plan: PlanCode): number =>
  PLANS.find((offer) => offer.plan === plan)!.priceCents;
