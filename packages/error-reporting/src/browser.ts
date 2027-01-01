/**
 * For code that runs in a browser (`@repo/error-reporting/browser`): describes an unexpected error without data of a
 * user and decides whether to send it. Every app sends its reports to `api` itself. Nothing of Sentry is in here.
 */

export type StackFrame = {
  /** A path of this app's bundle, without the site and the query. */
  filename: string;
  function: string;
  lineno: number;
  colno: number;
};

/** What a browser app tells the API about an error: nothing typed by a user. */
export type ErrorReport = {
  type: string;
  /** The API passes it on only when it is known to hold no user data. */
  message: string;
  /** Innermost call last, as Sentry wants them. */
  frames: StackFrame[];
};

const MAX_FRAMES = 50;
const MAX_MESSAGE = 500;

/** Any file of this site. */
const ANY_FILE = /^\/[\w/.~-]{1,200}$/;

/** Noise of browsers that says nothing about our code. */
const IGNORED_MESSAGES = [/^ResizeObserver loop/, /^Script error\.?$/];

/**
 * Describes an unexpected error of this app, or says `undefined` for one that
 * needs no report: refusals and failures of requests (the services report
 * theirs), cancelled work, and errors of code that is not ours, such as a
 * browser extension.
 *
 * `files` are the paths of the app's own code. An inline script has the address
 * of its page: where that may name a user, allow the bundle only.
 */
export function describeError(
  error: unknown,
  origin: string,
  files: RegExp = ANY_FILE,
): ErrorReport | undefined {
  if (!(error instanceof Error)) {
    return { type: "NonError", message: "", frames: [] };
  }
  if (isFailedRequest(error) || error.name === "AbortError") return undefined;
  if (IGNORED_MESSAGES.some((ignored) => ignored.test(error.message)))
    return undefined;

  const calls = callsOf(error);
  const frames = calls.flatMap((call) => ownFrame(call, origin, files) ?? []);
  // Calls, but none of ours: an extension or a script of another site
  if (calls.length > 0 && frames.length === 0) return undefined;

  return {
    type: /^\w{1,60}$/.test(error.name) ? error.name : "Error",
    message: messageOf(error.message),
    frames: frames.slice(0, MAX_FRAMES).reverse(),
  };
}

/** An error of the generated API client or of axios, known by its shape: neither library is needed here. */
function isFailedRequest(error: Error): boolean {
  return (
    error.name === "ApiError" ||
    (error as { isAxiosError?: unknown }).isAxiosError === true
  );
}

/** Messages with a known beginning and anything after it: only the beginning is sent. */
const KNOWN_BEGINNINGS = [
  // React's production errors put the values of the app after `;`
  /^Minified React error #\d+/,
  // Next.js says after it who asked for the file and why it failed
  /^Failed to load chunk \/_next\/static\/[\w/.~-]+/,
];

function messageOf(message: string): string {
  const known = KNOWN_BEGINNINGS.map((start) => start.exec(message)?.[0]);
  return (known.find(Boolean) ?? message).slice(0, MAX_MESSAGE);
}

/** Browsers tell these of a violation instead of an address. */
const BLOCKED_KINDS = ["inline", "eval", "wasm-eval", "data", "blob"];

/**
 * Describes what the Content-Security-Policy of the app blocked, or says
 * `undefined` for the work of a browser extension. The site is named for
 * scripts only: that of a picture or a link may come from a resume.
 */
export function describeViolation(
  violation: Pick<
    SecurityPolicyViolationEvent,
    | "effectiveDirective"
    | "blockedURI"
    | "sourceFile"
    | "lineNumber"
    | "columnNumber"
  >,
  origin: string,
): ErrorReport | undefined {
  const { effectiveDirective, blockedURI, sourceFile } = violation;
  if (
    [blockedURI, sourceFile].some((from) =>
      /^[\w-]*extension\b/.test(from ?? ""),
    )
  )
    return undefined;

  const site = URL.canParse(blockedURI) ? new URL(blockedURI).hostname : "";
  const blocked = BLOCKED_KINDS.includes(blockedURI)
    ? blockedURI
    : (effectiveDirective.startsWith("script-src") && site) || "an address";
  const frame = ownFrame(
    {
      name: "",
      url: sourceFile ?? "",
      lineno: violation.lineNumber,
      colno: violation.columnNumber,
    },
    origin,
  );
  return {
    type: "SecurityPolicyViolation",
    message: `${effectiveDirective} blocked ${blocked}`,
    frames: frame ? [frame] : [],
  };
}

type Call = { name: string; url: string; lineno: number; colno: number };

/**
 * Reads the stack, innermost call first, in the forms of Chromium
 * (`    at Editor (https://site/x.js:1:20)`) and of Firefox and Safari
 * (`Editor@https://site/x.js:1:20`).
 */
function callsOf(error: Error): Call[] {
  const { stack = "", message } = error;
  // The stack may start with the message, which may have lines that look like calls.
  const start = message ? stack.indexOf(message) : -1;
  const lines = (start < 0 ? stack : stack.slice(start + message.length)).split(
    "\n",
  );
  return lines.flatMap((line) => {
    const match =
      /^\s*at (?:(.+?) \()?(\S+?):(\d+):(\d+)\)?\s*$/.exec(line) ??
      /^\s*(.*?)@(\S+?):(\d+):(\d+)\s*$/.exec(line);
    if (!match) return [];
    const [, name = "", url = "", lineno, colno] = match;
    return [{ name, url, lineno: Number(lineno), colno: Number(colno) }];
  });
}

/** The call as a frame if it is in a file of this site, otherwise `undefined`. */
function ownFrame(
  call: Call,
  origin: string,
  files: RegExp = ANY_FILE,
): StackFrame | undefined {
  let url: URL;
  try {
    url = new URL(call.url);
  } catch {
    return undefined;
  }
  if (url.origin !== origin || !files.test(url.pathname)) return undefined;
  return {
    filename: url.pathname,
    function: call.name.replace(/[^\w$.<>/ []/g, "").slice(0, 120),
    lineno: call.lineno,
    colno: call.colno,
  };
}

/** The same error is sent once in this time: a loop is one report. */
const REPEAT_AFTER_MS = 60 * 60 * 1000;
/** No page sends more than this, whatever happens on it. */
const MAX_REPORTS_PER_PAGE = 20;

/**
 * Passes reports of one page on to `post`: each once an hour, a limited number of them, and not before the connection
 * is back when it is lost. `bodyOf` is asked at once, as the page may be another one by then. `forget` lets a test start
 * again.
 */
export function createOutbox<Operation extends string, Body>(
  bodyOf: (report: ErrorReport, operation: Operation) => Body,
  post: (body: Body) => void,
) {
  const sentAt = new Map<string, number>();
  let sentCount = 0;

  return {
    send(report: ErrorReport | undefined, operation: Operation): void {
      if (!report) return;
      const top = report.frames.at(-1);
      const key = [
        operation,
        report.type,
        report.message,
        top?.filename,
        top?.lineno,
        top?.colno,
      ].join("|");
      const now = Date.now();
      const last = sentAt.get(key);
      if (
        (last !== undefined && now - last < REPEAT_AFTER_MS) ||
        sentCount >= MAX_REPORTS_PER_PAGE
      ) {
        return;
      }
      sentAt.set(key, now);
      sentCount += 1;

      const body = bodyOf(report, operation);
      if (navigator.onLine === false)
        window.addEventListener("online", () => post(body), { once: true });
      else post(body);
    },
    forget(): void {
      sentAt.clear();
      sentCount = 0;
    },
  };
}

/** Hears what no code of ours caught: errors of event handlers and timers, and promises nobody waited for. */
export function listenForErrors(
  report: (error: unknown, operation: "error" | "unhandled-rejection") => void,
): void {
  window.addEventListener("error", (event) => {
    // A picture or a script that did not load: not an error of our code
    if (event.target && event.target !== window) return;
    report(event.error ?? new Error(event.message), "error");
  });
  window.addEventListener("unhandledrejection", (event) => {
    report(event.reason, "unhandled-rejection");
  });
}
