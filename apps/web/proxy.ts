import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { acceptedLanguages, isLocale, preferredLocale } from "@repo/i18n";

/** Held the chosen language until December 2026, for a year. Nothing reads it: remove this once it has expired everywhere. */
const OLD_LANGUAGE_COOKIE = "LANGUAGE";

/**
 * Shows a page whose address names no language in the one of the visitor's browser; the address stays as it is. Nothing
 * is remembered: a language chosen on the site is in the address, and one chosen in the app is in the account.
 */
export function proxy(request: NextRequest) {
  const response = answer(request);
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
