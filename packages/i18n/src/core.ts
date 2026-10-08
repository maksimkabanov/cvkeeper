export type Locale = "ru" | "en" | "es";
export const defaultLocale: Locale = "en";
export const locales: Locale[] = ["ru", "en", "es"];

export function isLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}

// Утилита для получения значения по вложенному ключу ("nav.home")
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

// Синхронная фабрика для создания фетчера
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

// Добавляем фетчер для нестроковых (сырых) значений (массивы, объекты)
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
