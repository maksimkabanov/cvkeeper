import { ClientErrorsService } from "@repo/api-client";
import {
  createOutbox,
  describeError,
  describeViolation,
} from "@repo/error-reporting/browser";
import { routeOf } from "./route-of";

type Report = Parameters<typeof ClientErrorsService.clientErrorsControllerReport>[0];
/** Where the error was caught; the API knows the same words. */
type ErrorOperation = Report["operation"];

const outbox = createOutbox(
  (report, operation: ErrorOperation): Report => {
    const version = import.meta.env.VITE_APP_VERSION;
    return {
      app: "workplace",
      ...report,
      operation,
      route: routeOf(window.location.pathname),
      ...(version && { version }),
    };
  },
  (body) => {
    ClientErrorsService.clientErrorsControllerReport(body).catch(() => undefined);
  },
);

/**
 * Sends an unexpected error to the API, which passes it on to the error
 * reports. Never throws: a report that fails is dropped.
 */
export function reportError(error: unknown, operation: ErrorOperation): void {
  outbox.send(describeError(error, window.location.origin), operation);
}

/** Sends what the Content-Security-Policy blocked, in the same way. */
export function reportViolation(event: SecurityPolicyViolationEvent): void {
  outbox.send(describeViolation(event, window.location.origin), "csp");
}

/** Lets a test start again from no reports sent. */
export const forgetSentReports = outbox.forget;
