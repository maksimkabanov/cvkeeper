import type { Plugin } from "vite";
import en from "./src/locales/en.json" with { type: "json" };
import es from "./src/locales/es.json" with { type: "json" };
import fr from "./src/locales/fr.json" with { type: "json" };
import pt from "./src/locales/pt.json" with { type: "json" };
import ru from "./src/locales/ru.json" with { type: "json" };

/** Messengers want an absolute address of the picture. The same as `SITE_URL` of `apps/web/lib/site.ts`. */
const SITE_URL = "https://cvkeeper.maxkab.com";

const PAGES = {
  en: { file: "index.html", ogLocale: "en_US", texts: en.linkPreview },
  es: { file: "index.es.html", ogLocale: "es_ES", texts: es.linkPreview },
  fr: { file: "index.fr.html", ogLocale: "fr_FR", texts: fr.linkPreview },
  pt: { file: "index.pt.html", ogLocale: "pt_BR", texts: pt.linkPreview },
  ru: { file: "index.ru.html", ogLocale: "ru_RU", texts: ru.linkPreview },
};

/**
 * Part of the icons' addresses: raise it when an icon changes. Cloudflare and browsers keep an answer by the full
 * address, so a new one is never answered with the old icon, or with a 404 from before the file existed.
 */
const ICONS_VERSION = 1;

type PageLocale = keyof typeof PAGES;

export const PAGE_LOCALES = Object.keys(PAGES) as PageLocale[];
export const pageFile = (locale: PageLocale) => PAGES[locale].file;

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/** Title, icons and the link preview of a language. The icons and the picture are files of `apps/web`. */
function headOf(locale: PageLocale): string[] {
  const { ogLocale, texts } = PAGES[locale];
  const title = escapeHtml(texts.title);
  const description = escapeHtml(texts.description);

  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="icon" href="/favicon.ico?v=${ICONS_VERSION}" sizes="48x48" />`,
    `<link rel="icon" href="/icon.svg?v=${ICONS_VERSION}" type="image/svg+xml" sizes="any" />`,
    `<link rel="apple-touch-icon" href="/apple-icon.png?v=${ICONS_VERSION}" />`,
    `<link rel="manifest" href="/manifest.webmanifest?v=${ICONS_VERSION}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="cvkeeper" />`,
    `<meta property="og:locale" content="${ogLocale}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${SITE_URL}/social/${locale}.jpg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(texts.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
}

/** The built page in a language: its `lang` and its head. `dictionary` is the address of its texts, to load them at once. */
export function localizePage(html: string, locale: PageLocale, dictionary?: string): string {
  const head = [...headOf(locale), ...(dictionary ? [`<link rel="modulepreload" crossorigin href="${dictionary}" />`] : [])]
    .map((tag) => `    ${tag}\n`)
    .join("");
  return html
    .replace(/<html lang="[^"]*"/, () => `<html lang="${locale}"`)
    .replace(/[ \t]*<\/head>/, () => `${head}  </head>`);
}

/**
 * Writes the page once for every language, as messengers and search engines read its head without running scripts.
 * `nginx.conf` picks the file by the address. The dev server knows only the English one.
 */
export function localizedPages(): Plugin {
  let base = "/";
  return {
    name: "localized-pages",
    configResolved(config) {
      base = config.base;
    },
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler: (html, { server }) =>
        server ? localizePage(html, "en") : undefined,
    },
    generateBundle(_options, bundle) {
      const page = bundle["index.html"];
      if (page?.type !== "asset") throw new Error("index.html was not built");
      const html = String(page.source);
      const dictionaryOf = (locale: PageLocale) => {
        const chunk = Object.values(bundle).find(
          (file) => file.type === "chunk" && file.facadeModuleId?.endsWith(`/src/locales/${locale}.json`),
        );
        if (!chunk) throw new Error(`The texts of ${locale} are not a file of their own: import them only in load-dictionary.ts`);
        return base + chunk.fileName;
      };
      for (const locale of PAGE_LOCALES) {
        // The English page is also that of every address without a language, so it cannot know the texts
        const source = localizePage(html, locale, locale === "en" ? undefined : dictionaryOf(locale));
        if (locale === "en") page.source = source;
        else
          this.emitFile({ type: "asset", fileName: pageFile(locale), source });
      }
    },
  };
}
