/** Public address of the site, for links that must be absolute. Apart from `site.ts`, which the browser cannot load. */
export const SITE_URL = "https://cvkeeper.maxkab.com";

/** Pages of the site without the locale, in the order of the sitemap. */
export const SITE_PAGES = [
  "",
  "/templates",
  "/tailoring",
  "/business",
  "/business/features",
  "/about",
  "/faq",
  "/privacy",
  "/terms",
] as const;
