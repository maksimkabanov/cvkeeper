import { createTransport, dsnFromString, Scope } from "@sentry/core";
import { ServerRuntimeClient } from "@sentry/core/server";
import { describeError } from "./describe-error";

/** Where an error happened, in words of ours: never a value of a user. */
export type ErrorContext = {
  /** A job outside a request, such as `send-mail`. */
  operation?: string;
  method?: string;
  /** The pattern of the route (`/api/profile-data/:id`), not the address. */
  route?: string;
};

/** The same error is reported once in this time: an outage is one message. */
const REPEAT_AFTER_MS = 60 * 60 * 1000;
/** Longest wait for a report to leave before the process exits. */
const FLUSH_TIMEOUT_MS = 2000;

let client: ServerRuntimeClient | undefined;
let serviceName = "";
const reportedAt = new Map<string, number>();

/**
 * Turns reports on when `SENTRY_DSN` is set; otherwise `reportError` does
 * nothing. The client has no integrations, so it collects nothing by itself:
 * a report holds only what `reportError` puts in it.
 */
export function startErrorReports(
  service: string,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const dsn = env.SENTRY_DSN?.trim();
  if (!dsn || client) return;
  if (!dsnFromString(dsn)) {
    // Not the value: whatever was pasted there may be a secret
    console.error("SENTRY_DSN is not a valid DSN, errors are not reported");
    return;
  }

  client = new ServerRuntimeClient({
    dsn,
    platform: "node",
    release: env.SENTRY_RELEASE?.trim() || undefined,
    environment: env.NODE_ENV || "development",
    sendClientReports: false,
    integrations: [],
    stackParser: () => [],
    transport: (options) =>
      createTransport(options, async ({ body }) => {
        const response = await fetch(options.url, {
          method: "POST",
          headers: options.headers,
          body: body as RequestInit["body"],
          signal: AbortSignal.timeout(10_000),
        });
        await response.arrayBuffer();
        return {
          statusCode: response.status,
          headers: {
            "x-sentry-rate-limits": response.headers.get(
              "x-sentry-rate-limits",
            ),
            "retry-after": response.headers.get("retry-after"),
          },
        };
      }),
  });
  client.init();
  serviceName = service;

  // Node would print the error and exit with 1; this only sends it first.
  const crash = (operation: string) => (error: unknown) => {
    console.error(error);
    reportError(error, { operation });
    void flushErrorReports().then(() => process.exit(1));
  };
  process.on("uncaughtException", crash("uncaught-exception"));
  process.on("unhandledRejection", crash("unhandled-rejection"));
}

/** Reports an unexpected error. Never throws and never waits. */
export function reportError(error: unknown, context: ErrorContext = {}): void {
  if (!client) return;
  const { type, message, codes, frames } = describeError(error);
  const last = frames.filter((frame) => frame.in_app).at(-1) ?? frames.at(-1);
  const place = last ? `${last.filename}:${last.lineno}` : "";
  if (wasJustReported([type, ...codes, place, ...Object.values(context)])) {
    return;
  }

  client.captureEvent(
    {
      level: "error",
      exception: {
        values: [{ type, value: message, stacktrace: { frames } }],
      },
      tags: {
        service: serviceName,
        ...context,
        ...(codes.length > 0 && { codes: codes.join(", ") }),
      },
    },
    {},
    // A scope of its own: nothing set elsewhere gets into the report
    new Scope(),
  );
}

/** Waits for the reports on their way, for a process about to exit. */
export async function flushErrorReports(): Promise<void> {
  await client?.flush(FLUSH_TIMEOUT_MS);
}

function wasJustReported(parts: (string | undefined)[]): boolean {
  const now = Date.now();
  for (const [key, at] of reportedAt) {
    if (at <= now - REPEAT_AFTER_MS) reportedAt.delete(key);
  }
  const key = parts.join("|");
  if (reportedAt.has(key)) return true;
  reportedAt.set(key, now);
  return false;
}
