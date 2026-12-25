/**
 * What the plans of companies allow, from the least to the best, for who has none of them yet. `COMPANY_PLANS` of the api
 * enforces it: change them together. What is counted over time is a month's.
 */
export const COMPANY_PLANS = {
  COMPANY_25: { employees: 25, managers: 3, profiles: 150, links: 25, prints: 1000, parses: 100, aiActions: 200 },
  COMPANY_100: { employees: 100, managers: 10, profiles: 600, links: 100, prints: 4000, parses: 300, aiActions: 600 },
  COMPANY_300: { employees: 300, managers: 25, profiles: 1800, links: 300, prints: 12000, parses: 900, aiActions: 1500 },
} as const;

export type CompanyPlanCode = keyof typeof COMPANY_PLANS;

export const COMPANY_PLAN_CODES = Object.keys(COMPANY_PLANS) as CompanyPlanCode[];

export const isCompanyPlan = (code: string): code is CompanyPlanCode => (COMPANY_PLAN_CODES as string[]).includes(code);

/** A text under `plans.companyFeatures` with its number. */
export type Feature = { key: string; values?: Record<string, string> };

export const companyFeatures = (plan: CompanyPlanCode, locale: string): Feature[] =>
  Object.entries(COMPANY_PLANS[plan]).map(([metric, count]) => ({
    key: `plans.companyFeatures.${metric}`,
    values: { count: new Intl.NumberFormat(locale).format(count) },
  }));
