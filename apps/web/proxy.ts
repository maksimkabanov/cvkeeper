import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { defaultLocale, isLocale, locales } from "@repo/i18n";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/_next/") || pathname.includes(".")) {
    return NextResponse.next();
  }

  const savedLocale = request.cookies.get("NEXT_LOCALE")?.value;
  const preferredLocale =
    savedLocale !== undefined && isLocale(savedLocale)
      ? savedLocale
      : defaultLocale;

  if (pathname.startsWith("/api/")) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("X-Locale", preferredLocale);
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  const hasLocalePrefix = locales.some(
    (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`,
  );

  if (!hasLocalePrefix) {
    const url = request.nextUrl.clone();
    url.pathname = `/${preferredLocale}${pathname === "/" ? "" : pathname}`;

    // A messenger has no cookie: a link copied from an address without a locale gets an English preview. So a visitor
    // who chose another language is sent to its address, which says the language to everyone.
    if (preferredLocale !== defaultLocale) {
      return NextResponse.redirect(url, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const response = NextResponse.rewrite(url);
    response.cookies.set("NEXT_LOCALE", preferredLocale, { path: "/" });
    return response;
  }

  const currentLocale = locales.find(
    (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`,
  )!;
  const response = NextResponse.next();
  response.cookies.set("NEXT_LOCALE", currentLocale, { path: "/" });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
