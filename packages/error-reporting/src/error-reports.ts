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
/** The window of `maxPerDay`. */
const DAY_MS = 24 * 60 * 60 * 1000;
/** Longest wait for a report to leave before the process exits. */
const FLUSH_TIMEOUT_MS = 2000;

type State = {
  client?: ServerRuntimeClient;
  /** The client of `SENTRY_CLIENT_DSN`, for errors of browser apps. */
  clientErrorsClient?: ServerRuntimeClient;
  serviceName: string;
  reportedAt: Map<string, number>;
  /** When the last reports of a browser app with a `maxPerDay` were sent. */
  limitedAt: Map<string, number[]>;
};

const STATE = Symbol.for("@repo/error-reporting");

/**
 * One for the whole process: Next.js puts a copy of this module into each of its
 * bundles, and only one of them starts the reports.
 */
const state: State = ((globalThis as { [STATE]?: State })[STATE] ??= {
  serviceName: "",
  reportedAt: new Map(),
  limitedAt: new Map(),
} satisfies State);

/**
 * Turns reports on when `SENTRY_DSN` is set; otherwise `reportError` does
 * nothing. The client has no integrations, so it collects nothing by itself:
 * a report holds only what `reportError` puts in it.
 *
 * Errors of browser apps (`reportClientError`) go to `SENTRY_CLIENT_DSN`, a
 * project of their own, so the noise of browsers stays apart from errors of
 * the services. Without it they go to `SENTRY_DSN`.
 *
 * An error nobody caught ends the process, as Node does. `exitOnCrash: false` is
 * for a host that goes on after one and logs it itself, such as Next.js.
 */
export function startErrorReports(
  service: string,
  env: NodeJS.ProcessEnv = process.env,
  { exitOnCrash = true }: { exitOnCrash?: boolean } = {},
): void {
  if (state.client || state.clientErrorsClient) return;
  state.client = createClient("SENTRY_DSN", "node", env);
  state.clientErrorsClient = createClient(
    "SENTRY_CLIENT_DSN",
    "javascript",
    env,
  );
  if (!state.client) return;
  state.serviceName = service;

  // Node would print the error and exit with 1; this only sends it first.
  const crash = (operation: string) => (error: unknown) => {
    if (exitOnCrash) console.error(error);
    reportError(error, { operation });
    if (!exitOnCrash) return;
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
  const { client, serviceName } = state;
  if (!client) return;
  send(client, describeError(error), { service: serviceName, ...context });
}

/**
 * Reports an error of a browser app, such as `workplace`, through this
 * service: the browser gets no DSN, and the report passes the same filter.
 * It goes to `SENTRY_CLIENT_DSN` when that is set, else to `SENTRY_DSN`.
 *
 * `maxPerDay` is for an app whose reports anyone can send without signing in:
 * made-up ones must not use up the quota.
 */
export function reportClientError(
  app: string,
  error: ClientError,
  context: ClientErrorContext = {},
  { maxPerDay = Infinity }: { maxPerDay?: number } = {},
): void {
  const target = state.clientErrorsClient ?? state.client;
  if (!target) return;
  send(
    target,
    {
      type: /^\w{1,60}$/.test(error.type) ? error.type : "Error",
      message: safeMessage(error.message),
      codes: [],
      frames: error.frames.slice(-MAX_FRAMES).map((frame) => ({
        ...frame,
        // The name CI uploads the source map under (`ci.yml`)
        abs_path: `app://${frame.filename}`,
        in_app: true,
      })),
    },
    { service: app, ...context },
    {
      // Of the page, not of this service: a tab may be older, and its files have maps of their own
      release: context.version && `${app}@${context.version}`,
      isAllowed: () => takesAnother(app, maxPerDay),
    },
  );
}

function send(
  target: ServerRuntimeClient,
  { type, message, codes, frames }: ErrorFacts,
  tags: Record<string, string | undefined>,
  {
    release,
    isAllowed = () => true,
  }: { release?: string; isAllowed?: () => boolean } = {},
): void {
  const last = frames.filter((frame) => frame.in_app).at(-1) ?? frames.at(-1);
  const place = last ? `${last.filename}:${last.lineno}` : "";
  const parts = [type, message, ...codes, place, ...Object.values(tags)];
  const key = parts.join("|");
  if (wasJustReported(key) || !isAllowed()) return;
  state.reportedAt.set(key, Date.now());

  target.captureEvent(
    {
      level: "error",
      ...(release && { release }),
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
    state.client?.flush(FLUSH_TIMEOUT_MS),
    state.clientErrorsClient?.flush(FLUSH_TIMEOUT_MS),
  ]);
}

function wasJustReported(key: string): boolean {
  const now = Date.now();
  for (const [reported, at] of state.reportedAt) {
    if (at <= now - REPEAT_AFTER_MS) state.reportedAt.delete(reported);
  }
  return state.reportedAt.has(key);
}

/** Counts one more report of the app, unless it has sent `maxPerDay` already. */
function takesAnother(app: string, maxPerDay: number): boolean {
  if (maxPerDay === Infinity) return true;
  const now = Date.now();
  const recent = (state.limitedAt.get(app) ?? []).filter(
    (at) => at > now - DAY_MS,
  );
  const allowed = recent.length < maxPerDay;
  state.limitedAt.set(app, allowed ? [...recent, now] : recent);
  return allowed;
}
