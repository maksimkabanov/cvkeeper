import { PlanCode } from '../../generated/client';

/**
 * Plans of a person, from the least to the best: a later one has everything of
 * the ones before. Prices are with VAT, in euro cents.
 * What the plans promise is written in the texts of the workplace (`plans`) and
 * in the questions of the site, and enforced by `src/entitlements/plans.ts` of
 * the api: change them together.
 */
const PLANS: { plan: PlanCode; priceCents: number }[] = [
  { plan: PlanCode.PLUS, priceCents: 399 },
  { plan: PlanCode.AI, priceCents: 1199 },
];

/**
 * Plans of companies in the same order: the most employees, and an estimated
 * price of a month without VAT, in euro cents. Their limits are in
 * `COMPANY_PLANS` of the api.
 */
export const COMPANY_PLANS: {
  plan: PlanCode;
  employees: number;
  netPriceCents: number;
}[] = [
  { plan: PlanCode.COMPANY_25, employees: 25, netPriceCents: 2900 },
  { plan: PlanCode.COMPANY_100, employees: 100, netPriceCents: 8900 },
  { plan: PlanCode.COMPANY_300, employees: 300, netPriceCents: 21900 },
];

/** Given for a month for free, by hand and once, to a person who asks for it. */
export const FREE_MONTH_PLAN = PlanCode.AI;

/** As shown to who asks: with VAT to a person, without it to a company. */
export const priceOf = (plan: PlanCode): number =>
  PLANS.find((offer) => offer.plan === plan)?.priceCents ??
  COMPANY_PLANS.find((offer) => offer.plan === plan)!.netPriceCents;

export const isCompanyPlan = (plan: PlanCode): boolean =>
  COMPANY_PLANS.some((offer) => offer.plan === plan);

const codesOf = (offers: { plan: PlanCode }[]) =>
  offers.map(({ plan }) => plan);

/** The plans of a company or of a person, from the least to the best. */
export const planCodes = (ofCompany: boolean): PlanCode[] =>
  codesOf(ofCompany ? COMPANY_PLANS : PLANS);

/** Orders the plans of one kind; those of different kinds never meet. */
export const rankOf = (plan: PlanCode): number =>
  planCodes(isCompanyPlan(plan)).indexOf(plan);
