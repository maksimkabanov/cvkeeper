import type { AuthService } from "@repo/api-client";
import { companyFeatures, isCompanyPlan, type CompanyPlanCode, type Feature } from "./company-plans";

export type Offers = Awaited<ReturnType<typeof AuthService.authControllerPlanOffers>>;

export type PlanCode = Offers["plans"][number]["plan"];

/** What led to the plans: a limit that a plan raises, or the account page. */
export type PlanSource = Parameters<typeof AuthService.authControllerRequestPlan>[0]["source"];

/** What each plan of a person promises: keys under `plans.<plan>.features`. */
export const PLAN_FEATURES: Record<Exclude<PlanCode, CompanyPlanCode>, readonly string[]> = {
  PLUS: ["profiles", "parses", "prints"],
  AI: ["plus", "tailor", "letter", "actions"],
};

export const PERSON_PLAN_CODES = Object.keys(PLAN_FEATURES) as (keyof typeof PLAN_FEATURES)[];

/** The plan to ask for to get a month for free, while the person has not had it. */
export const freeMonthOf = (offers: Offers) => offers.plans.find(({ freeMonth }) => freeMonth);

/** What a plan promises, for its card. */
export const planFeatures = (plan: PlanCode, locale: string): Feature[] =>
  isCompanyPlan(plan)
    ? companyFeatures(plan, locale)
    : PLAN_FEATURES[plan].map((feature) => ({ key: `plans.${plan}.features.${feature}` }));

/** `€3.99` in the format of the language, from cents. */
export const priceText = (priceCents: number, locale: string): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(priceCents / 100);

/**
 * The limit to offer plans for, from the key of a problem with a PDF import.
 * The others protect the service (attempts, a full queue): no plan lifts them.
 */
export function sourceOfPdfProblem(key: string): PlanSource | undefined {
  if (key === "limit") return "PARSES";
  if (key === "profiles") return "PROFILES";
  return undefined;
}
