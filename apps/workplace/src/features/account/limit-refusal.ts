import { ApiError } from "@repo/api-client";

/**
 * A limit of `auth` that refused a request, and when it allows one again:
 * `mail` the emails of the whole service for a day, `emailCodes` the codes of
 * the account for a day, `emailChanges` the email changes in 30 days,
 * `invitations` those of a company, or to one address, for a day.
 */
export type LimitRefusal = {
  kind: "mail" | "emailCodes" | "emailChanges" | "invitations";
  availableAt: Date;
};

const METRICS = ["emailCodes", "emailChanges", "invitations"] as const;

/** The limit an `auth` call was refused for, if it was. */
export function limitRefusalOf(error: unknown): LimitRefusal | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const body = error.body as
    | { code?: unknown; metric?: unknown; availableAt?: unknown }
    | null
    | undefined;
  if (typeof body?.availableAt !== "string") return undefined;
  const availableAt = new Date(body.availableAt);
  if (Number.isNaN(availableAt.getTime())) return undefined;

  if (error.status === 503 && body.code === "SERVICE_LIMIT_REACHED") {
    return { kind: "mail", availableAt };
  }
  const metric = METRICS.find((known) => known === body.metric);
  if (error.status === 429 && body.code === "LIMIT_REACHED" && metric) {
    return { kind: metric, availableAt };
  }
  return undefined;
}

/** When a limit allows the next try, in the user's language. */
export const availableAtText = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
