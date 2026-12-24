import { ApiError } from "@repo/api-client";
import axios from "axios";

/** Where the error was caught; the API knows the same words. */
export type ErrorOperation = "render" | "error" | "unhandled-rejection" | "print" | "csp";

export type StackFrame = {
  /** A path of this app's bundle, without the site and the query. */
  filename: string;
  function: string;
  lineno: number;
  colno: number;
};

/** What the workplace tells the API about an error: nothing typed by a user. */
export type ErrorReport = {
  type: string;
  /** The API passes it on only when it is known to hold no user data. */
  message: string;
  /** Innermost call last, as Sentry wants them. */
  frames: StackFrame[];
};

const MAX_FRAMES = 50;
const MAX_MESSAGE = 500;

/** Noise of browsers that says nothing about our code. */
const IGNORED_MESSAGES = [/^ResizeObserver loop/, /^Script error\.?$/];

/**
 * Describes an unexpected error of this app, or says `undefined` for one that
 * needs no report: refusals and failures of requests (the services report
 * theirs), cancelled work, and errors of code that is not ours, such as a
 * browser extension.
 */
export function describeError(
  error: unknown,
  origin: string,
): ErrorReport | undefined {
  if (!(error instanceof Error)) {
    return { type: "NonError", message: "", frames: [] };
  }
  if (
    error instanceof ApiError ||
    axios.isAxiosError(error) ||
    error.name === "AbortError"
  ) {
    return undefined;
  }
  if (IGNORED_MESSAGES.some((ignored) => ignored.test(error.message)))
    return undefined;

  const calls = callsOf(error);
  const frames = calls.flatMap((call) => ownFrame(call, origin) ?? []);
  // Calls, but none of ours: an extension or a script of another site
  if (calls.length > 0 && frames.length === 0) return undefined;

  return {
    type: /^\w{1,60}$/.test(error.name) ? error.name : "Error",
    message: messageOf(error.message),
    frames: frames.slice(0, MAX_FRAMES).reverse(),
  };
}

/** React's production errors put the values of the app after `;`: leave them out. */
function messageOf(message: string): string {
  const react = /^Minified React error #\d+/.exec(message);
  return (react ? react[0] : message).slice(0, MAX_MESSAGE);
}

/** Browsers tell these of a violation instead of an address. */
const BLOCKED_KINDS = ["inline", "eval", "wasm-eval", "data", "blob"];

/**
 * Describes what the Content-Security-Policy of the app blocked, or would
 * block, or says `undefined` for the work of a browser extension. The site is
 * named for scripts only: that of a picture or a link may come from a resume.
 */
export function describeViolation(
  violation: Pick<
    SecurityPolicyViolationEvent,
    "effectiveDirective" | "blockedURI" | "sourceFile" | "lineNumber" | "columnNumber"
  >,
  origin: string,
): ErrorReport | undefined {
  const { effectiveDirective, blockedURI, sourceFile } = violation;
  if ([blockedURI, sourceFile].some((from) => /^[\w-]*extension\b/.test(from ?? ""))) return undefined;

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
function ownFrame(call: Call, origin: string): StackFrame | undefined {
  let url: URL;
  try {
    url = new URL(call.url);
  } catch {
    return undefined;
  }
  if (url.origin !== origin || !/^\/[\w/.-]{1,200}$/.test(url.pathname))
    return undefined;
  return {
    filename: url.pathname,
    function: call.name.replace(/[^\w$.<>/ []/g, "").slice(0, 120),
    lineno: call.lineno,
    colno: call.colno,
  };
}

/**
 * The page as a pattern: the address without the language and `/workplace`,
 * and every part that is not a plain word (an id) as `:id`.
 */
export function routeOf(pathname: string): string {
  const inApp = pathname.replace(/^(\/[\w-]+)?\/workplace(?=\/|$)/i, "");
  const parts = inApp
    .split("/")
    .filter(Boolean)
    .map((part) => (/^[a-z-]{1,30}$/.test(part) ? part : ":id"));
  return `/${parts.join("/")}`.slice(0, 120);
}
