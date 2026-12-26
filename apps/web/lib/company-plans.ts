/** Planned plans of companies, as `apps/api/src/entitlements/plans.ts` and the workplace name them; prices in euros a month without VAT. */
export const COMPANY_PLANS = [
  {
    id: "COMPANY_25",
    employees: 25,
    price: 29,
    limits: { managers: 3, profiles: 150, parses: 100, aiActions: 200 },
  },
  {
    id: "COMPANY_100",
    employees: 100,
    price: 89,
    limits: { managers: 10, profiles: 600, parses: 300, aiActions: 600 },
  },
  {
    id: "COMPANY_300",
    employees: 300,
    price: 219,
    limits: { managers: 25, profiles: 1800, parses: 900, aiActions: 1500 },
  },
] as const;

export type CompanyLimit = keyof (typeof COMPANY_PLANS)[number]["limits"];
