import type { AuthService } from "@repo/api-client";
import { ApiError } from "@repo/api-client";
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

/** What the plan gives today, as keys of texts: not what `PLAN_FEATURES` promises for the day it is sold. */
export const INVITATION_FEATURES: Record<PlanCode, readonly string[]> = {
  PLUS,
  AI: [...PLUS, "plans.AI.features.tailor", "plans.invitation.actions"],
};

/** Why an invitation cannot be accepted: keys under `plans.invitation`, each with a `…Text` that explains it. */
export type InvitationProblem = "unknown" | "closed" | "used" | "nothing" | "company";

/** `undefined` for a failure that may pass: it is worth another try. */
export function invitationProblemOf(error: unknown): InvitationProblem | undefined {
  if (!(error instanceof ApiError)) return undefined;
  if (error.status === 404) return "unknown";
  if (error.status === 410) return "closed";
  if (error.status !== 409) return undefined;
  const { code } = (error.body ?? {}) as { code?: unknown };
  return code === "NOTHING_TO_ADD" ? "nothing" : "used";
}
