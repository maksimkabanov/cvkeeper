import { describe, expect, it } from "vitest";
import adminEn from "../features/admin/locales/en.json";
import adminEs from "../features/admin/locales/es.json";
import adminRu from "../features/admin/locales/ru.json";
import jsonEn from "../features/profile-json/locales/en.json";
import jsonEs from "../features/profile-json/locales/es.json";
import jsonRu from "../features/profile-json/locales/ru.json";
import en from "./en.json";
import es from "./es.json";
import ru from "./ru.json";

/** Every text of a dictionary by its path, as the placeholders it holds. */
const placeholdersOf = (value: unknown, path = ""): Record<string, string[]> =>
  typeof value === "string"
    ? { [path]: (value.match(/\{\w+\}/g) ?? []).sort() }
    : Object.assign(
        {},
        ...Object.entries(value as object).map(([key, child]) =>
          placeholdersOf(child, path ? `${path}.${key}` : key),
        ),
      );

const blanksOf = (value: unknown, path = ""): string[] =>
  typeof value === "string"
    ? value.trim()
      ? []
      : [path]
    : Object.entries(value as object).flatMap(([key, child]) =>
        blanksOf(child, path ? `${path}.${key}` : key),
      );

const dictionaries = {
  app: { en, es, ru },
  admin: { en: adminEn, es: adminEs, ru: adminRu },
  "JSON tools": { en: jsonEn, es: jsonEs, ru: jsonRu },
};

describe.each(Object.entries(dictionaries))("translations of the %s", (_name, languages) => {
  it.each(Object.entries(languages))("%s has the keys and placeholders of en", (_locale, dictionary) => {
    expect(placeholdersOf(dictionary)).toEqual(placeholdersOf(languages.en));
  });

  it.each(Object.entries(languages))("%s has no empty text", (_locale, dictionary) => {
    expect(blanksOf(dictionary)).toEqual([]);
  });
});
