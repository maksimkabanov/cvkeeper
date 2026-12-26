import { ApiError } from "@repo/api-client";

/** HTTP status of a failed call, if it has one. */
export function statusOf(error: unknown): number | undefined {
  return error instanceof ApiError ? error.status : undefined;
}

/** Which kind of refusal it is, when the api names it. */
export function codeOf(error: unknown): unknown {
  return error instanceof ApiError ? (error.body as { code?: unknown } | undefined)?.code : undefined;
}

/** How much of `metric` an account or a company may have, when the call failed for it. */
export function limitReachedOf(error: unknown, metric: "profiles" | "names" | "employees" | "managers" | "offers"): number | undefined {
  if (!(error instanceof ApiError) || error.status !== 403) return undefined;
  const body = error.body as
    | { code?: unknown; metric?: unknown; limit?: unknown }
    | undefined;
  return body?.code === "LIMIT_REACHED" &&
    body.metric === metric &&
    typeof body.limit === "number"
    ? body.limit
    : undefined;
}

export const profileLimitOf = (error: unknown) => limitReachedOf(error, "profiles");

/** How many different names the profiles of a person may have, when a save was refused for one more. */
export const nameLimitOf = (error: unknown) => limitReachedOf(error, "names");

/** Validation messages of a 400 answer, e.g. `content.work.0.url must be ...`. */
export function validationMessages(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.status !== 400) return [];
  const message = (error.body as { message?: unknown } | undefined)?.message;
  if (Array.isArray(message)) return message.map(String);
  return typeof message === "string" ? [message] : [];
}
