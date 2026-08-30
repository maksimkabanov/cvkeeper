import {
  createTranslationsFetcher,
  createRawTranslationsFetcher,
} from "@repo/i18n";
import ru from "../locales/ru.json";
import en from "../locales/en.json";
import es from "../locales/es.json";

export const resources = { ru, en, es };

export const getTranslations = createTranslationsFetcher(resources);
export const getRawTranslations = createRawTranslationsFetcher(resources);
