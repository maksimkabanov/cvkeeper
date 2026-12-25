import type { AuthService } from "@repo/api-client";
import { ApiError } from "@repo/api-client";
import { companyFeatures, isCompanyPlan, type Feature } from "./company-plans";
import type { PlanCode } from "./offer";

export type Invitation = Awaited<ReturnType<typeof AuthService.planInvitationsControllerPlanInvitation>>;

export const INVITATION_ROUTE = "invitation/:code";

/** The code in the address of an invitation; `undefined` at any other address. */
export const invitationCodeOf = (pathname: string): string | undefined =>
  /^\/invitation\/([\w-]+)\/?$/.exec(pathname)?.[1];

/** The address to send to people. */
export const invitationAddress = (code: string): string =>
  `${window.location.origin}/workplace/invitation/${code}`;

/** `3 months` in the language. */
export const durationText = ({ count, unit }: Invitation["duration"], locale: string): string =>
  new Intl.NumberFormat(locale, {
    style: "unit",
    unit: unit === "DAY" ? "day" : "month",
    unitDisplay: "long",
  }).format(count);

const PLUS = ["profiles", "parses", "prints"].map((key) => `plans.PLUS.features.${key}`);

/** What the plan gives today: not what `PLAN_FEATURES` promises for the day it is sold. */
export function invitationFeatures(plan: PlanCode, locale: string): Feature[] {
  if (isCompanyPlan(plan)) return companyFeatures(plan, locale);
  const keys = plan === "AI" ? [...PLUS, "plans.AI.features.tailor", "plans.invitation.actions"] : PLUS;
  return keys.map((key) => ({ key }));
}

/** Why an invitation cannot be accepted: keys under `plans.invitation`, each with a `…Text` that explains it. */
export type InvitationProblem =
  | "unknown"
  | "closed"
  | "used"
  | "nothing"
  | "companiesOnly"
  | "ownerOnly"
  | "individualsOnly";

const REFUSALS: Record<string, InvitationProblem> = {
  NOTHING_TO_ADD: "nothing",
  COMPANIES_ONLY: "companiesOnly",
  OWNER_ONLY: "ownerOnly",
  INDIVIDUALS_ONLY: "individualsOnly",
};

/** `undefined` for a failure that may pass: it is worth another try. */
export function invitationProblemOf(error: unknown): InvitationProblem | undefined {
  if (!(error instanceof ApiError)) return undefined;
  if (error.status === 404) return "unknown";
  if (error.status === 410) return "closed";
  if (error.status !== 409) return undefined;
  const { code } = (error.body ?? {}) as { code?: unknown };
  return REFUSALS[String(code)] ?? "used";
}
