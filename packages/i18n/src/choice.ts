import { defaultLocale, isLocale, type Locale } from "./core";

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

/** The language for an address that names none: the first language of the browser we have, then English. */
export function preferredLocale(browserLanguages: readonly string[]): Locale {
  return (
    browserLanguages
      .map((tag) => tag.toLowerCase().split("-")[0] ?? "")
      .find(isLocale) ?? defaultLocale
  );
}
