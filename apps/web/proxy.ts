import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { acceptedLanguages, isLocale, preferredLocale } from "@repo/i18n";
import { reportError } from "@repo/error-reporting/reports";
import { sharedKeyOf } from "@repo/api-client/shared-resume-ahead";
import { SHARED_CODE_HEADER } from "./lib/shared-preview";

/** Held the chosen language until December 2026, for a year. Nothing reads it: remove this once it has expired everywhere. */
const OLD_LANGUAGE_COOKIE = "LANGUAGE";

/** The address of a shared resume, `/r/<code>` or `/r/<handle>/<name>`, or of an offer, `/o/<code>`. */
const SHARED = /^\/(?:(r)\/[^/]+(?:\/[^/]+)?|(o)\/[^/]+)\/?$/;

/**
 * Shows a page whose address names no language in the one of the visitor's browser; the address stays as it is. Nothing
 * is remembered: a language chosen on the site is in the address, and one chosen in the app is in the account.
 */
export function proxy(request: NextRequest) {
  let response: NextResponse;
  try {
    response = answer(request);
  } catch (error) {
    // Next.js tells `onRequestError` nothing of a proxy in Node. Not the address: that of a shared resume is its key
    reportError(error, { operation: "proxy", method: request.method });
    throw error;
  }
  if (request.cookies.has(OLD_LANGUAGE_COOKIE)) {
    response.cookies.delete(OLD_LANGUAGE_COOKIE);
  }
  return response;
}

function answer(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const [first = ""] = pathname.split("/").filter(Boolean);

  // In dev the workplace comes through here as well (`next.config.mjs`); it finds its language itself.
  if (isLocale(first) || first === "workplace") return NextResponse.next();

  const locale = preferredLocale(
    acceptedLanguages(request.headers.get("accept-language")),
  );
  const url = request.nextUrl.clone();
  const [, resume, offer] = SHARED.exec(pathname) ?? [];
  const page = resume ?? offer;
  if (page) {
    // One page for all links: the browser reads the code from the address, which stays, the link preview of a
    // resume from the header
    const forwarded = new Headers(request.headers);
    if (resume) {
      forwarded.set(SHARED_CODE_HEADER, sharedKeyOf(pathname) ?? "");
    }
    url.pathname = `/${locale}/${page}`;
    return NextResponse.rewrite(url, {
      request: { headers: forwarded },
      headers: {
        "Cache-Control": "private, no-cache, no-transform",
        // Not in `robots.txt`: a crawler kept out would never see this and could still list the address
        "X-Robots-Tag": "noindex, nofollow",
        // The address is the key to the page: no other site may learn it
        "Referrer-Policy": "same-origin",
      },
    });
  }
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  // The pages are built ahead and may be cached for a year, but this address answers differently to each visitor.
  // `no-transform` as in `next.config.mjs`.
  return NextResponse.rewrite(url, {
    headers: { "Cache-Control": "private, no-cache, no-transform" },
  });
}

export const config = {
  // Pages only: an address with a dot is a file.
  matcher: ["/((?!_next/|api/|.*\\.).*)"],
};
