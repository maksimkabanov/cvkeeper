import ru from "./locales/ru.json";
import en from "./locales/en.json";
import es from "./locales/es.json";

const uiDictionaries = { en, es, ru };

export type Locale = "ru" | "en" | "es";
export const defaultLocale: Locale = "en";
export const locales: Locale[] = ["en", "es", "ru"];

export function isLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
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

// Автоматически объединяет словари приложения со словарями общих компонентов
export function mergeDictionaries(appResources: Record<string, any>) {
  const merged: Record<string, any> = {};
  for (const loc of locales) {
    const uiDict = uiDictionaries[loc as Locale] || {};
    const appDict = appResources[loc] || {};

    merged[loc] = {
      ...uiDict,
      ...appDict,
    };
  }
  return merged;
}

export function createTranslationsFetcher(resources: Record<string, any>) {
  const merged = mergeDictionaries(resources);
  return function getTranslations({
    locale,
    namespace,
  }: {
    locale: string;
    namespace?: string;
  }) {
    const activeLocale = isLocale(locale) ? locale : defaultLocale;
    const translations = merged[activeLocale] || {};
    return (key: string, fallback?: string): string => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const value = getNestedTranslation(translations, fullKey);
      return typeof value === "string" ? value : fallback || key;
    };
  };
}

export function createRawTranslationsFetcher(resources: Record<string, any>) {
  const merged = mergeDictionaries(resources);
  return function getRawTranslations({
    locale,
    namespace,
  }: {
    locale: string;
    namespace?: string;
  }) {
    const activeLocale = isLocale(locale) ? locale : defaultLocale;
    const translations = merged[activeLocale] || {};
    return (key: string, fallback?: unknown): unknown => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const value = getNestedTranslation(translations, fullKey);
      return value !== undefined ? value : fallback;
    };
  };
}
