import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  acceptedLanguages,
  isLocale,
  LANGUAGE_COOKIE,
  preferredLocale,
} from "@repo/i18n";

/**
 * Sends an address without a language to the visitor's one. It never saves a language: Next.js loads the links of a page
 * ahead, the ones to other languages too, so a cookie set here would change the language without a click.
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
  return NextResponse.redirect(url, {
    headers: { "Cache-Control": "no-store" },
  });
}

export const config = {
  // Pages only: an address with a dot is a file.
  matcher: ["/((?!_next/|api/|.*\\.).*)"],
};
