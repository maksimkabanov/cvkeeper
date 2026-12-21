import type { Locale } from "@repo/i18n";

/** The address of the same page in another language: `/en/faq` becomes `/ru/faq`. */
export function withLocale(pathname: string, locale: Locale): string {
  const segments = pathname.split("/");
  segments[1] = locale;
  return segments.join("/");
}
