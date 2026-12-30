import type { ApiError } from "@repo/api-client";
import { limitRefusalOf } from "../account/limit-refusal";
import { statusOf } from "../profile-data/api";

export type InviteProblem = { message: string; availableAt?: Date };

const REFUSALS: Record<string, string> = {
  EMAIL_TAKEN: "company.accounts.taken",
  HAS_ACCOUNT: "company.accounts.hasAccount",
  OTHER_EMAIL: "company.accounts.otherEmail",
};

/** Why an invitation was not sent: a key of a text, and for a limit when it allows the next one. */
export function inviteProblemOf(error: unknown): InviteProblem {
  const limit = limitRefusalOf(error);
  if (limit) {
    const message = limit.kind === "mail" ? "account.email.mailLimit" : "company.accounts.limit";
    return { message, availableAt: limit.availableAt };
  }
  switch (statusOf(error)) {
    case 400:
      return { message: "account.email.invalid" };
    case 404:
      return { message: "company.employees.gone" };
    case 409: {
      const { code } = ((error as ApiError).body ?? {}) as { code?: string };
      return { message: REFUSALS[code ?? ""] ?? "profiles.errorGeneric" };
    }
    case 429:
      return { message: "company.accounts.tooSoon" };
    default:
      return { message: "profiles.errorGeneric" };
  }
}
