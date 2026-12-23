export type Locale = "en" | "es" | "fr" | "pt" | "ru";
export const defaultLocale: Locale = "en";
export const locales: Locale[] = ["en", "es", "fr", "pt", "ru"];

export function isLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}

/**
 * The address of the same page in `locale`, for the links with which a person changes the language. For `ru`, the
 * link to Russian, both `/en/faq` and `/faq` give `/ru/faq`. It redirects nobody.
 */
export function withLocale(pathname: string, locale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  const page = isLocale(segments[0] ?? "") ? segments.slice(1) : segments;
  return `/${[locale, ...page].join("/")}`;
}

export function getNestedTranslation(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== "object") return undefined;
  const keys = path.split(".");
  let current: any = obj;
  for (const k of keys) {
    if (current && typeof current === "object" && k in current) {
      current = current[k];
    } else {
      return undefined;
    }
  }
  return current;
}

export function createTranslationsFetcher(resources: Record<string, any>) {
  return function getTranslations({
    locale,
    namespace,
  }: {
    locale: string;
    namespace?: string;
  }) {
    const activeLocale = isLocale(locale) ? locale : defaultLocale;
    const translations = resources[activeLocale] || {};
    return (key: string, fallback?: string): string => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const value = getNestedTranslation(translations, fullKey);
      return typeof value === "string" ? value : fallback || key;
    };
  };
}

export function createRawTranslationsFetcher(resources: Record<string, any>) {
  return function getRawTranslations({
    locale,
    namespace,
  }: {
    locale: string;
    namespace?: string;
  }) {
    const activeLocale = isLocale(locale) ? locale : defaultLocale;
    const translations = resources[activeLocale] || {};
    return (key: string, fallback?: unknown): unknown => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const value = getNestedTranslation(translations, fullKey);
      return value !== undefined ? value : fallback;
    };
  };
}
