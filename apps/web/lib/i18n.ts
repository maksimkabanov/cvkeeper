import {
  createTranslationsFetcher,
  createRawTranslationsFetcher,
} from "@repo/i18n";
import ru from "../locales/ru.json";
import en from "../locales/en.json";
import es from "../locales/es.json";
import fr from "../locales/fr.json";
import pt from "../locales/pt.json";

export const resources = { ru, en, es, fr, pt };

export const getTranslations = createTranslationsFetcher(resources);
export const getRawTranslations = createRawTranslationsFetcher(resources);
