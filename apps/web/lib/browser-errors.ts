import type { ClientErrorsService } from "@repo/api-client";
import {
  createOutbox,
  describeError,
  listenForErrors,
} from "@repo/error-reporting/browser";
import { isLocale } from "@repo/i18n";
import { SITE_PAGES } from "./site-url";

type SiteError = Parameters<
  typeof ClientErrorsService.siteErrorsControllerReport
>[0];

/** Only files of the bundle: an inline script has the address of its page, and that of a shared resume is its key. */
const BUNDLE = /^\/_next\/static\/[\w/.~-]{1,200}$/;
const PAGES: readonly string[] = SITE_PAGES;

/** The page as a pattern, without its language: never the code or the name of a link, or what a visitor typed. */
export function siteRouteOf(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (isLocale(parts[0])) parts.shift();
  const [first] = parts;
  if (first === undefined) return "/";
  if (first === "r" || first === "o") return `/${first}/:code`;
  const page = `/${parts.join("/")}`;
  return PAGES.includes(page) ? page : "/:missing";
}

const version = process.env.NEXT_PUBLIC_APP_VERSION;

const outbox = createOutbox(
  (report, operation: SiteError["operation"]): SiteError => ({
    ...report,
    operation,
    route: siteRouteOf(location.pathname),
    ...(version && { version }),
  }),
  (body) => {
    // Not the generated client: this code is on every page, and axios is not
    fetch("/api/site-errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "omit",
      // Also from a page that is being left
      keepalive: true,
    }).catch(() => undefined);
  },
);

/**
 * Sends errors of this page that nobody caught to `api`, which passes them on. Errors of rendering come the same way:
 * Next.js gives those without an error page of ours to the window.
 */
export function installErrorReports(): void {
  listenForErrors((error, operation) =>
    outbox.send(describeError(error, location.origin, BUNDLE), operation),
  );
}
