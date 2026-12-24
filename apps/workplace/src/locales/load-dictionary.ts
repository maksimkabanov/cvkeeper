import type { Dictionary, Locale } from "@repo/i18n";

/** Each is a file of its own, so that nobody downloads the languages they do not read. Import none of them statically. */
const DICTIONARIES: Record<Locale, () => Promise<{ default: Dictionary }>> = {
  en: () => import("./en.json"),
  es: () => import("./es.json"),
  fr: () => import("./fr.json"),
  pt: () => import("./pt.json"),
  ru: () => import("./ru.json"),
};

/** The texts of the app in a language. */
export const loadDictionary = async (locale: Locale): Promise<Dictionary> =>
  (await DICTIONARIES[locale]()).default;
