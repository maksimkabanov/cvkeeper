import ru from "../locales/ru.json";
import en from "../locales/en.json";
import es from "../locales/es.json";

export const resources = {
  ru: { translation: ru },
  en: { translation: en },
  es: { translation: es },
} as const;

export type Locale = keyof typeof resources;
export const defaultLocale: Locale = "ru";
export const locales: Locale[] = ["ru", "en", "es"];

export function isLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}

function getNestedTranslation(obj: unknown, path: string): string | undefined {
  const result = getNestedRawTranslation(obj, path);
  return typeof result === "string" ? result : undefined;
}

function getNestedRawTranslation(
  obj: unknown,
  path: string,
): unknown | undefined {
  const keys = path.split(".");
  let result: any = obj;

  for (const k of keys) {
    if (result && typeof result === "object" && k in result) {
      result = result[k];
    } else {
      return undefined;
    }
  }
  return result;
}

export async function getTranslations({
  locale,
  namespace,
}: {
  locale: string;
  namespace?: string;
}) {
  const activeLocale = isLocale(locale) ? locale : defaultLocale;
  const translations = resources[activeLocale].translation;

  return (key: string, fallback?: string): string => {
    const fullKey = namespace ? `${namespace}.${key}` : key;
    const value = getNestedTranslation(translations, fullKey);
    return value || fallback || key;
  };
}

export async function getRawTranslations({
  locale,
  namespace,
}: {
  locale: string;
  namespace?: string;
}) {
  const activeLocale = isLocale(locale) ? locale : defaultLocale;
  const translations = resources[activeLocale].translation;

  return (key: string, fallback?: unknown): unknown => {
    const fullKey = namespace ? `${namespace}.${key}` : key;
    // Используем getNestedRawTranslation вместо getNestedTranslation
    const value = getNestedRawTranslation(translations, fullKey);
    return value !== undefined ? value : fallback || key;
  };
}
