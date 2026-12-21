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
/** The client of `SENTRY_CLIENT_DSN`, for errors of browser apps. */
let clientErrorsClient: ServerRuntimeClient | undefined;
let serviceName = "";
const reportedAt = new Map<string, number>();

/**
 * Turns reports on when `SENTRY_DSN` is set; otherwise `reportError` does
 * nothing. The client has no integrations, so it collects nothing by itself:
 * a report holds only what `reportError` puts in it.
 *
 * Errors of browser apps (`reportClientError`) go to `SENTRY_CLIENT_DSN`, a
 * project of their own, so the noise of browsers stays apart from errors of
 * the services. Without it they go to `SENTRY_DSN`.
 */
export function startErrorReports(
  service: string,
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (client || clientErrorsClient) return;
  client = createClient("SENTRY_DSN", "node", env);
  clientErrorsClient = createClient("SENTRY_CLIENT_DSN", "javascript", env);
  if (!client) return;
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

/** A client for the DSN in `variable`, or none when it is unset or invalid. */
function createClient(
  variable: "SENTRY_DSN" | "SENTRY_CLIENT_DSN",
  platform: "node" | "javascript",
  env: NodeJS.ProcessEnv,
): ServerRuntimeClient | undefined {
  const dsn = env[variable]?.trim();
  if (!dsn) return undefined;
  if (!dsnFromString(dsn)) {
    // Not the value: whatever was pasted there may be a secret
    console.error(`${variable} is not a valid DSN, errors are not reported`);
    return undefined;
  }

  const created = new ServerRuntimeClient({
    dsn,
    platform,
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
  created.init();
  return created;
}

/** Reports an unexpected error. Never throws and never waits. */
export function reportError(error: unknown, context: ErrorContext = {}): void {
  if (!client) return;
  send(client, describeError(error), { service: serviceName, ...context });
}

/**
 * Reports an error of a browser app, such as `workplace`, through this
 * service: the browser gets no DSN, and the report passes the same filter.
 * It goes to `SENTRY_CLIENT_DSN` when that is set, else to `SENTRY_DSN`.
 */
export function reportClientError(
  app: string,
  error: ClientError,
  context: ClientErrorContext = {},
): void {
  const target = clientErrorsClient ?? client;
  if (!target) return;
  send(
    target,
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
  target: ServerRuntimeClient,
  { type, message, codes, frames }: ErrorFacts,
  tags: Record<string, string | undefined>,
): void {
  const last = frames.filter((frame) => frame.in_app).at(-1) ?? frames.at(-1);
  const place = last ? `${last.filename}:${last.lineno}` : "";
  const parts = [type, message, ...codes, place, ...Object.values(tags)];
  if (wasJustReported(parts)) return;

  target.captureEvent(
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
  await Promise.all([
    client?.flush(FLUSH_TIMEOUT_MS),
    clientErrorsClient?.flush(FLUSH_TIMEOUT_MS),
  ]);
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
