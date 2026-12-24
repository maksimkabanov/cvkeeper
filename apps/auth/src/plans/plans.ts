import { PlanCode } from '../generated/client';

/**
 * Plans of a person, from the least to the best: a later one has everything of
 * the ones before. Prices are with VAT, in euro cents.
 * What the plans promise is written in the texts of the workplace (`plans`) and
 * in the questions of the site, and enforced by `src/entitlements/plans.ts` of
 * the api: change them together.
 */
export const PLANS: { plan: PlanCode; priceCents: number }[] = [
  { plan: PlanCode.PLUS, priceCents: 399 },
  { plan: PlanCode.AI, priceCents: 1199 },
];

/**
 * Plans of companies (item 6 of docs/roadmap.md): the most employees, and an
 * estimated price of a month without VAT, in euro cents. Their limits are in
 * `COMPANY_PLANS` of the api. There are no company accounts yet: nobody can
 * get such a plan, and no route shows them.
 */
export const COMPANY_PLANS = [
  { plan: 'COMPANY_25', employees: 25, netPriceCents: 2900 },
  { plan: 'COMPANY_100', employees: 100, netPriceCents: 8900 },
  { plan: 'COMPANY_300', employees: 300, netPriceCents: 21900 },
] as const;

export const priceOf = (plan: PlanCode): number =>
  PLANS.find((offer) => offer.plan === plan)!.priceCents;
