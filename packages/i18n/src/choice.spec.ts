import { describe, expect, it } from "vitest";
import { acceptedLanguages, languageCookie, preferredLocale } from "./choice";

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
  it("takes the choice over the browser", () => {
    expect(preferredLocale("en", ["ru"])).toBe("en");
  });

  it("takes the first language of the browser we have", () => {
    expect(preferredLocale(undefined, ["de-DE", "pt-PT", "en"])).toBe("pt");
  });

  it("ignores a choice we do not know", () => {
    expect(preferredLocale("de", ["RU-ru"])).toBe("ru");
  });

  it("falls back to English", () => {
    expect(preferredLocale(undefined, ["de", "*"])).toBe("en");
  });
});

it("remembers a choice for a year on the whole site", () => {
  expect(languageCookie("ru")).toBe(
    "LANGUAGE=ru; Path=/; Max-Age=31536000; SameSite=Lax",
  );
});
