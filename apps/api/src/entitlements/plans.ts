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

/** The one plan there is until item 2 of docs/roadmap.md adds the others. */
export const FREE_PLAN: PlanLimits = {
  profiles: 10,
  links: 5,
  parses: { limit: 3, days: 30 },
  parseAttempts: { limit: 3, days: 1 },
  aiActions: { limit: 3, days: 30 },
  aiAttempts: { limit: 5, days: 1 },
  prints: { limit: 20, days: 30 },
  sharedPrints: { limit: 20, days: 1 },
};
