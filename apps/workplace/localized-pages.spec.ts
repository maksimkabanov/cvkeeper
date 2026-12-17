import { readFileSync } from "node:fs";
import { locales } from "@repo/i18n";
import { describe, expect, it } from "vitest";
import { localizePage, PAGE_LOCALES, pageFile } from "./localized-pages";
import ru from "./src/locales/ru.json";

const read = (name: string) =>
  readFileSync(new URL(name, import.meta.url), "utf8");
const HTML = read("./index.html");

describe("localized pages", () => {
  it("has a page for every language of the interface", () => {
    expect([...PAGE_LOCALES].sort()).toEqual([...locales].sort());
  });

  it.each(PAGE_LOCALES)("%s: nginx serves its page", (locale) => {
    expect(read("./nginx.conf")).toContain(`/workplace/${pageFile(locale)};`);
  });

  it("writes the language, the title and the link preview into the page", () => {
    const page = localizePage(HTML, "ru");

    expect(page).toContain('<html lang="ru"');
    expect(page).toContain(`<title>${ru.linkPreview.title}</title>`);
    expect(page).toContain(
      `<meta property="og:title" content="${ru.linkPreview.title}" />`,
    );
    expect(page).toContain(
      '<meta property="og:image" content="https://cvkeeper.maxkab.com/social/ru.jpg" />',
    );
    expect(page).toContain('<meta property="og:locale" content="ru_RU" />');
  });

  it.each(PAGE_LOCALES)("%s: has one head with one title", (locale) => {
    const page = localizePage(HTML, locale);

    expect(page.match(/<title>/g)).toHaveLength(1);
    expect(page.match(/<\/head>/g)).toHaveLength(1);
  });

  it.each(PAGE_LOCALES)("%s: shows the icon of the site", (locale) => {
    const page = localizePage(HTML, locale);
    expect(page).toMatch(/href="\/icon\.svg\?v=\d+"/);
    expect(page).toMatch(/href="\/manifest\.webmanifest\?v=\d+"/);
  });
});
