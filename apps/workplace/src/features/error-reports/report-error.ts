import { ClientErrorsService } from "@repo/api-client";
import {
  describeError,
  describeViolation,
  routeOf,
  type ErrorOperation,
  type ErrorReport,
} from "./describe-error";

/** The same error is sent once in this time: a loop is one report. */
const REPEAT_AFTER_MS = 60 * 60 * 1000;
/** No page sends more than this, whatever happens on it. */
const MAX_REPORTS_PER_PAGE = 20;

const sentAt = new Map<string, number>();
let sentCount = 0;

/**
 * Sends an unexpected error to the API, which passes it on to the error
 * reports. Never throws: a report that fails is dropped.
 */
export function reportError(error: unknown, operation: ErrorOperation): void {
  send(describeError(error, window.location.origin), operation);
}

/** Sends what the Content-Security-Policy blocked, or would block, in the same way. */
export function reportViolation(event: SecurityPolicyViolationEvent): void {
  send(describeViolation(event, window.location.origin), "csp");
}

function send(report: ErrorReport | undefined, operation: ErrorOperation): void {
  if (!report) return;

  const top = report.frames[report.frames.length - 1];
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

  const version = import.meta.env.VITE_APP_VERSION;
  const body = {
    app: "workplace" as const,
    ...report,
    operation,
    route: routeOf(window.location.pathname),
    ...(version && { version }),
  };
  const post = () =>
    void ClientErrorsService.clientErrorsControllerReport(body).catch(
      () => undefined,
    );
  // A lost connection is reported once it is back
  if (navigator.onLine === false)
    window.addEventListener("online", post, { once: true });
  else post();
}

/** Lets a test start again from no reports sent. */
export function forgetSentReports(): void {
  sentAt.clear();
  sentCount = 0;
}
