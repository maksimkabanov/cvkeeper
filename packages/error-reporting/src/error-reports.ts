import { createTransport, dsnFromString, Scope } from "@sentry/core";
import { ServerRuntimeClient } from "@sentry/core/server";
import {
  describeError,
  MAX_FRAMES,
  safeMessage,
  type ErrorFacts,
  type StackFrame,
} from "./describe-error";

/** Where an error happened, in words of ours: never a value of a user. */
export type ErrorContext = {
  /** A job outside a request, such as `send-mail`. */
  operation?: string;
  method?: string;
  /** The pattern of the route (`/api/profile-data/:id`), not the address. */
  route?: string;
};

/**
 * An error a browser app found and described itself. It comes from outside,
 * so the message is filtered again here: only a known one is sent.
 */
export type ClientError = {
  type: string;
  message: string;
  /** Innermost call last; the file is a path of the app's own bundle. */
  frames: Omit<StackFrame, "in_app">[];
};

/** Where a browser app was, in words of ours: never a value of a user. */
export type ClientErrorContext = {
  /** The pattern of the page (`/profiles/:id`), not the address. */
  route?: string;
  /** The version of the app that the page runs. */
  version?: string;
  /** Where the error was caught, such as `render` or `unhandled-rejection`. */
  operation?: string;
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
  send(describeError(error), { service: serviceName, ...context });
}

/**
 * Reports an error of a browser app, such as `workplace`, through this
 * service: the browser gets no DSN, and the report passes the same filter.
 */
export function reportClientError(
  app: string,
  error: ClientError,
  context: ClientErrorContext = {},
): void {
  if (!client) return;
  send(
    {
      type: /^\w{1,60}$/.test(error.type) ? error.type : "Error",
      message: safeMessage(error.message),
      codes: [],
      frames: error.frames
        .slice(-MAX_FRAMES)
        .map((frame) => ({ ...frame, in_app: true })),
    },
    { service: app, ...context },
  );
}

function send(
  { type, message, codes, frames }: ErrorFacts,
  tags: Record<string, string | undefined>,
): void {
  const last = frames.filter((frame) => frame.in_app).at(-1) ?? frames.at(-1);
  const place = last ? `${last.filename}:${last.lineno}` : "";
  if (wasJustReported([type, ...codes, place, ...Object.values(tags)])) {
    return;
  }

  client?.captureEvent(
    {
      level: "error",
      exception: {
        values: [{ type, value: message, stacktrace: { frames } }],
      },
      tags: {
        ...tags,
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
