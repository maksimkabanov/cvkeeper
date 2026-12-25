import { ApiError } from "@repo/api-client";

/** Why an invitation of a company cannot be accepted: keys under `company.join`, each with a `…Text` that explains it. */
export type JoinProblem = "unknown" | "closed" | "taken";

/** `undefined` for a failure that may pass: it is worth another try. */
export function joinProblemOf(error: unknown): JoinProblem | undefined {
  if (!(error instanceof ApiError)) return undefined;
  if (error.status === 404) return "unknown";
  if (error.status === 410) return "closed";
  if (error.status !== 409) return undefined;
  const { code } = (error.body ?? {}) as { code?: unknown };
  // The others mean that the person can sign in already, or needs a newer link
  return code === "EMAIL_TAKEN" ? "taken" : "closed";
}

const JOIN_PATH = "/join";

/** The code in the address of an invitation. It is after `#`, which no server sees; empty when it got lost. */
export function joinCodeOf({ pathname, hash }: { pathname: string; hash: string }): string | undefined {
  return pathname.replace(/\/+$/, "") === JOIN_PATH ? hash.slice(1) : undefined;
}
