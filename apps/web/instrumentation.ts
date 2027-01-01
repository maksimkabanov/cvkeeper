import type { Instrumentation } from "next";

export async function register(): Promise<void> {
  // Next.js builds this file for the Edge runtime too, which has no `process.on`; nothing here runs there
  if (process.env.NEXT_RUNTIME === "edge") return;
  const { startErrorReports } = await import("@repo/error-reporting/reports");
  // Next.js logs an error nobody caught and goes on serving: so does this
  startErrorReports("web", process.env, { exitOnCrash: false });
}

/** Errors of pages and routes, which Next.js has logged and answered. `proxy.ts` reports its own. */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  { method },
  { routePath, routeType },
) => {
  if (process.env.NEXT_RUNTIME === "edge" || routeType === "proxy") return;
  const { reportError } = await import("@repo/error-reporting/reports");
  reportError(error, {
    operation: routeType,
    method,
    // The pattern (`/[locale]/r`), not the address
    route: routePath,
  });
};
