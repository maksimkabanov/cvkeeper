import type { Locale } from "@repo/i18n";
import { describe, expect, it } from "vitest";
import { allFeatures } from "../content/features";
import { searchFeatures } from "./search-features";

const find = (locale: Locale, query: string) =>
  searchFeatures(allFeatures(locale), query).map(({ id }) => id);

describe("searchFeatures", () => {
  it.each<[Locale, string, string]>([
    ["ru", "линкедин", "linkedin"],
    ["ru", "как удалить аккаунт", "your-data"],
    ["ru", "сопроводительное письмо", "cover-letter"],
    ["ru", "сколько стоит", "free"],
    ["ru", "подогнать под вакансии", "tailor"],
    ["ru", "СМЕНИТЬ ШРИФТ", "templates"],
    ["ru", "ошибка после отправки", "share"],
    ["en", "delete my account", "your-data"],
    ["en", "cover letter", "cover-letter"],
    ["en", "chatgpt job description", "tailor"],
    ["en", "without names", "company-anonymous"],
    ["es", "traduccion", "languages"],
    ["es", "cuánto cuesta", "free"],
  ])("finds in %s for “%s” first of all %s", (locale, query, id) => {
    expect(find(locale, query)[0]).toBe(id);
  });

  it("finds by the beginning of a word while it is typed", () => {
    expect(find("en", "linke")).toContain("linkedin");
  });

  it("finds the import of a PDF for a Word file", () => {
    expect(find("ru", "ворд")).toContain("pdf-import");
  });

  it.each(["", "   ", "?!", "zzzz"])("finds nothing for “%s”", (query) => {
    expect(find("en", query)).toEqual([]);
  });
});
