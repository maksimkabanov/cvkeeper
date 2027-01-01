import type { ErrorInfo } from "react";
import type { RootOptions } from "react-dom/client";
import { listenForErrors } from "@repo/error-reporting/browser";
import { reportError, reportViolation } from "./report-error";

/**
 * Reports what no code of ours caught: errors of event handlers and timers,
 * and promises nobody waited for. Errors of rendering come through
 * `rootErrorOptions` instead.
 */
export function installErrorReports(): void {
  listenForErrors(reportError);
  document.addEventListener("securitypolicyviolation", reportViolation);
}

/**
 * Hooks of React for errors of rendering: caught by a boundary (the page's
 * `errorElement` or a `SectionErrorBoundary`) or by none. Both still log the
 * error, as React does without them.
 */
export const rootErrorOptions: Pick<
  RootOptions,
  "onCaughtError" | "onUncaughtError"
> = {
  onCaughtError: (error: unknown, info: ErrorInfo) => {
    console.error(error, info.componentStack);
    reportError(error, "render");
  },
  onUncaughtError: (error: unknown, info: ErrorInfo) => {
    console.error(error, info.componentStack);
    reportError(error, "render");
  },
};
