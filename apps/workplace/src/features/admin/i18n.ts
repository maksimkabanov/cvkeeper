import { useCallback } from "react";
import { getNestedTranslation } from "@repo/i18n";
import { format, useProfileT } from "../profile-data/i18n";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import pt from "./locales/pt.json";
import ru from "./locales/ru.json";

const dictionaries = { en, es, fr, pt, ru };

/**
 * `useProfileT` that also knows the texts of the admin pages (`admin.*`). They are not in the dictionaries of the app,
 * which everyone downloads: import this only from what is loaded for an admin.
 */
export function useAdminT() {
  const { tr: appTr, locale } = useProfileT();

  const tr = useCallback(
    (key: string, values?: Record<string, string | number>) => {
      const text = getNestedTranslation(dictionaries[locale], key);
      return typeof text === "string" ? format(text, values ?? {}) : appTr(key, values);
    },
    [appTr, locale],
  );

  return { tr, locale };
}
