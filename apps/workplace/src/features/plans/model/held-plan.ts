import type { PlanService } from "@repo/api-client";
import { COMPANY_PLAN_CODES } from "./company-plans";
import { PERSON_PLAN_CODES, type PlanCode } from "./offer";

/** The plan the user has, as `GET /api/plan` answers. */
export type HeldPlan = Awaited<ReturnType<typeof PlanService.planControllerPlan>>;

/** From the least to the best within a kind; plans of a person and of a company never meet. */
const ORDER: readonly HeldPlan["plan"][] = ["FREE", ...PERSON_PLAN_CODES, ...COMPANY_PLAN_CODES];

/** Whether an account with the plan `held` has everything of `plan` already. */
export const hasPlan = (held: HeldPlan["plan"], plan: PlanCode): boolean =>
  ORDER.indexOf(held) >= ORDER.indexOf(plan);

/**
 * What the window with the plans may show. While it is not known whose limits these are, it offers nothing: no plan of a
 * person raises those of a company, and the reverse.
 */
export function offerView({
  held,
  plans,
  failed,
}: {
  held?: unknown;
  plans?: unknown;
  failed: boolean;
}): "plans" | "failed" | "loading" {
  if (held && plans) return "plans";
  return failed ? "failed" : "loading";
}

type Line = { key: string; values: Record<string, number> };

/** What is left of the limits, as texts under `plans.limits`. */
export function limitLines({ limits }: Pick<HeldPlan, "limits">): (Line & { metric: string })[] {
  const { profiles, links, parses, prints, aiActions, employees } = limits;
  const stock = ({ used, limit }: typeof profiles): Line => ({ key: "used", values: { used, limit } });
  const flow = ({ remaining, limit, days }: typeof parses): Line => ({
    key: days === 1 ? "leftToday" : "left",
    values: { remaining, limit, days },
  });
  return [
    ...(employees ? [{ metric: "employees", ...stock(employees) }] : []),
    { metric: "profiles", ...stock(profiles) },
    { metric: "links", ...stock(links) },
    { metric: "prints", ...flow(prints) },
    { metric: "parses", ...flow(parses) },
    { metric: "aiActions", ...flow(aiActions) },
  ];
}
