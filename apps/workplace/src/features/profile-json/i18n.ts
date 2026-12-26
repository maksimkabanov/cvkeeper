import { useMemo } from "react";
import { getNestedTranslation, type Locale } from "@repo/i18n";
import { format, useProfileT } from "../profile-data/i18n";
import en from "./locales/en.json";
import es from "./locales/es.json";
import ru from "./locales/ru.json";

const dictionaries = { en, es, ru };

/** The texts of the JSON tools. They are not in the dictionaries of the app, which everyone downloads. */
export const jsonTexts =
  (locale: Locale) =>
  (key: string, values: Record<string, string | number> = {}): string => {
    const text = getNestedTranslation(dictionaries[locale], key);
    return typeof text === "string" ? format(text, values) : key;
  };

export function useJsonTexts() {
  const { locale } = useProfileT();
  return useMemo(() => jsonTexts(locale), [locale]);
}
