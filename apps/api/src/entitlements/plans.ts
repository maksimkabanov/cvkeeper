/** How often something may be done: `limit` times in `days` days. */
export type FlowLimit = { limit: number; days: number };

/** What a plan allows. */
export type PlanLimits = {
  /** Profiles a user may have at a time. */
  profiles: number;
  /** Resume files read into a profile by a language model. */
  parses: FlowLimit;
  /** Files sent to the model, read or not: keeps failures from being free. */
  parseAttempts: FlowLimit;
  /** Resumes printed to PDF. */
  prints: FlowLimit;
};

/** Metrics whose use is counted over time, in `UsageCounter`. */
export type FlowMetric = {
  [M in keyof PlanLimits]: PlanLimits[M] extends FlowLimit ? M : never;
}[keyof PlanLimits];

/** The one plan there is until item 2 of docs/roadmap.md adds the others. */
export const FREE_PLAN: PlanLimits = {
  profiles: 10,
  parses: { limit: 3, days: 30 },
  parseAttempts: { limit: 3, days: 1 },
  prints: { limit: 20, days: 30 },
};
