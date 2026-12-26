/** How often something may be done: `limit` times in `days` days. */
export type FlowLimit = { limit: number; days: number };

/** What a plan allows. */
export type PlanLimits = {
  /** Profiles a user may have at a time. */
  profiles: number;
  /** Links to resumes a user may have open at a time. */
  links: number;
  /** Resume files read into a profile by a language model. */
  parses: FlowLimit;
  /** Files sent to the model, read or not: keeps failures from being free. */
  parseAttempts: FlowLimit;
  /** What a language model does with a resume: one tailored to a vacancy. */
  aiActions: FlowLimit;
  /** The same, done or failed: keeps failures from being free. */
  aiAttempts: FlowLimit;
  /** Resumes printed to PDF. */
  prints: FlowLimit;
  /** PDFs made for the readers of the user's links: only against abuse, no page tells it. */
  sharedPrints: FlowLimit;
};

/** Metrics whose use is counted over time, in `UsageCounter`. */
export type FlowMetric = {
  [M in keyof PlanLimits]: PlanLimits[M] extends FlowLimit ? M : never;
}[keyof PlanLimits];

/** Metrics counted from the records a user has now. */
export type StockMetric = Exclude<keyof PlanLimits, FlowMetric>;

/** What a plan of a person allows; the names of a company have no limit. */
export type IndividualLimits = PlanLimits & {
  /**
   * Different names of people in the profiles: one person may need several
   * spellings, the resumes of many people belong to a company.
   */
  names: number;
};

/** The same in every plan, as no plan makes one person into many. */
const NAMES = 3;

/** What every account has when it has nothing better. */
export const FREE_PLAN: PlanLimits = {
  profiles: 5,
  links: 5,
  parses: { limit: 3, days: 30 },
  parseAttempts: { limit: 3, days: 1 },
  aiActions: { limit: 3, days: 30 },
  aiAttempts: { limit: 5, days: 1 },
  prints: { limit: 20, days: 30 },
  sharedPrints: { limit: 20, days: 1 },
};

const PLUS_PLAN: PlanLimits = {
  ...FREE_PLAN,
  profiles: 50,
  parses: { limit: 30, days: 30 },
  parseAttempts: { limit: 10, days: 1 },
  prints: { limit: 20, days: 1 },
};

const AI_PLAN: PlanLimits = {
  ...PLUS_PLAN,
  aiActions: { limit: 100, days: 30 },
  aiAttempts: { limit: 20, days: 1 },
};

/**
 * The plans of a person, from the least to the best: a later one allows
 * nothing less, so of several the last one counts. `auth` has their prices.
 */
export const INDIVIDUAL_PLANS = {
  FREE: { ...FREE_PLAN, names: NAMES },
  PLUS: { ...PLUS_PLAN, names: NAMES },
  AI: { ...AI_PLAN, names: NAMES },
} as const satisfies Record<string, IndividualLimits>;

/** What a company may do, all its people together. */
export type CompanyLimits = PlanLimits & {
  employees: number;
  /** Besides the owner. */
  managers: number;
  /** Offers to clients, in any state: each keeps copies of its resumes. */
  offers: number;
};

/**
 * Plans of companies by the number of employees, from the least to the best as
 * above. Without one a company has the first, enough to try it with a few people:
 * what costs us money is little more than a person has for free, or making a
 * company would be a way to get it. The workplace repeats the others in `model/company-plans.ts`.
 */
export const COMPANY_PLANS = {
  FREE: {
    ...FREE_PLAN,
    employees: 5,
    managers: 1,
    offers: 3,
    // Two for each employee: one to show them, one for a client
    profiles: 10,
    // One resume and one tailoring for each employee
    parses: { limit: 5, days: 30 },
    parseAttempts: { limit: 5, days: 1 },
    aiActions: { limit: 5, days: 30 },
  },
  COMPANY_25: {
    employees: 25,
    managers: 3,
    offers: 50,
    profiles: 150,
    links: 25,
    parses: { limit: 100, days: 30 },
    parseAttempts: { limit: 50, days: 1 },
    aiActions: { limit: 200, days: 30 },
    aiAttempts: { limit: 50, days: 1 },
    prints: { limit: 1000, days: 30 },
    sharedPrints: { limit: 100, days: 1 },
  },
  COMPANY_100: {
    employees: 100,
    managers: 10,
    offers: 200,
    profiles: 600,
    links: 100,
    parses: { limit: 300, days: 30 },
    parseAttempts: { limit: 150, days: 1 },
    aiActions: { limit: 600, days: 30 },
    aiAttempts: { limit: 100, days: 1 },
    prints: { limit: 4000, days: 30 },
    sharedPrints: { limit: 400, days: 1 },
  },
  COMPANY_300: {
    employees: 300,
    managers: 25,
    offers: 600,
    profiles: 1800,
    links: 300,
    parses: { limit: 900, days: 30 },
    parseAttempts: { limit: 300, days: 1 },
    aiActions: { limit: 1500, days: 30 },
    aiAttempts: { limit: 200, days: 1 },
    prints: { limit: 12000, days: 30 },
    sharedPrints: { limit: 1000, days: 1 },
  },
} as const satisfies Record<string, CompanyLimits>;

/** The days in which `Organization.employeeTailorings` counts. */
export const EMPLOYEE_TAILORING_DAYS = 30;
/** The most an owner may let each employee tailor in them. */
export const EMPLOYEE_TAILORINGS_MAX = 20;
/** Tries of one employee, done or failed, so that nobody uses up the day of the company. */
const EMPLOYEE_ATTEMPTS: FlowLimit = { limit: 5, days: 1 };

/** What of the AI actions of a company its employees may use all together: managers are never left without. */
export const forAllEmployees = ({ limit, days }: FlowLimit): FlowLimit => ({
  limit: Math.floor(limit / 2),
  days,
});

/** What of them one employee may use, of the `tailorings` the owner allows. */
export const forEachEmployee = (tailorings: number) => ({
  aiActions: { limit: tailorings, days: EMPLOYEE_TAILORING_DAYS },
  aiAttempts: EMPLOYEE_ATTEMPTS,
});

export type PlanCode =
  keyof typeof INDIVIDUAL_PLANS | keyof typeof COMPANY_PLANS;
/** Every code there is; `FREE` is the first of both kinds. */
export const PLAN_CODES = [
  ...new Set([...Object.keys(INDIVIDUAL_PLANS), ...Object.keys(COMPANY_PLANS)]),
] as PlanCode[];
