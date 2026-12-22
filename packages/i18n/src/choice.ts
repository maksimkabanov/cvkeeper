import { defaultLocale, isLocale, type Locale } from "./core";

/**
 * The cookie with the language a person chose. Only that choice writes it: a page that is merely opened, or loaded
 * ahead by a link, must not. The privacy policy names the cookie and its lifetime.
 */
export const LANGUAGE_COOKIE = "LANGUAGE";
const ONE_YEAR = 365 * 24 * 60 * 60;

/** Remembers a choice, as a value for `document.cookie`. */
export const languageCookie = (locale: Locale): string =>
  `${LANGUAGE_COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;

/** The languages of an `Accept-Language` header, the most wanted first. */
export function acceptedLanguages(header: string | null): string[] {
  return (header ?? "")
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.split(";").map((text) => text.trim());
      const quality = params.find((param) => param.startsWith("q="));
      return { tag, quality: quality ? Number(quality.slice(2)) : 1 };
    })
    .filter(({ tag, quality }) => tag !== "" && quality > 0)
    .sort((a, b) => b.quality - a.quality)
    .map(({ tag }) => tag);
}

/** The language for an address that names none: the choice, then the first language of the browser we have, then English. */
export function preferredLocale(
  chosen: string | undefined,
  browserLanguages: readonly string[],
): Locale {
  if (chosen !== undefined && isLocale(chosen)) return chosen;
  return (
    browserLanguages
      .map((tag) => tag.toLowerCase().split("-")[0] ?? "")
      .find(isLocale) ?? defaultLocale
  );
}
