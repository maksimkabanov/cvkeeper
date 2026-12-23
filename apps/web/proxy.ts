import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  acceptedLanguages,
  isLocale,
  LANGUAGE_COOKIE,
  preferredLocale,
} from "@repo/i18n";

/**
 * Shows a page whose address names no language in the visitor's one; the address stays as it is. It never saves a
 * language: Next.js loads the links of a page ahead, the ones to other languages too, so a cookie set here would change
 * the language without a click.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [first = ""] = pathname.split("/").filter(Boolean);

  // In dev the workplace comes through here as well (`next.config.mjs`); it finds its language itself.
  if (isLocale(first) || first === "workplace") return NextResponse.next();

  const locale = preferredLocale(
    request.cookies.get(LANGUAGE_COOKIE)?.value,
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
