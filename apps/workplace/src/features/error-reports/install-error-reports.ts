import type { ErrorInfo } from "react";
import type { RootOptions } from "react-dom/client";
import { reportError, reportViolation } from "./report-error";

/**
 * Reports what no code of ours caught: errors of event handlers and timers,
 * and promises nobody waited for. Errors of rendering come through
 * `rootErrorOptions` instead.
 */
export function installErrorReports(): void {
  window.addEventListener("error", (event) => {
    // A picture or a script that did not load: not an error of our code
    if (event.target && event.target !== window) return;
    reportError(event.error ?? new Error(event.message), "error");
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportError(event.reason, "unhandled-rejection");
  });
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
