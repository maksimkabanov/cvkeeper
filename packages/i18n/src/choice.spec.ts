import { describe, expect, it } from "vitest";
import { acceptedLanguages, preferredLocale } from "./choice";

describe("acceptedLanguages", () => {
  it("puts the most wanted language first", () => {
    expect(acceptedLanguages("en;q=0.5, ru-RU, fr;q=0.8")).toEqual([
      "ru-RU",
      "fr",
      "en",
    ]);
  });

  it("leaves out languages that are refused or broken", () => {
    expect(acceptedLanguages("fr;q=0, es;q=abc, , pt")).toEqual(["pt"]);
  });

  it("is empty without a header", () => {
    expect(acceptedLanguages(null)).toEqual([]);
  });
});

describe("preferredLocale", () => {
  it.each([
    ["the first language we have", ["de-DE", "pt-PT", "en"], "pt"],
    ["a language in any case of letters", ["RU-ru"], "ru"],
    ["English without a language we have", ["de", "*"], "en"],
  ])("takes %s", (_, languages, locale) => {
    expect(preferredLocale(languages)).toBe(locale);
  });
});
