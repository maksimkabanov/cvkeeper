import type { MetadataRoute } from "next";
import { locales } from "@repo/i18n";
import { alternateUrls, SITE_PAGES, SITE_URL } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return SITE_PAGES.flatMap((page) =>
    locales.map((locale) => ({
      url: `${SITE_URL}/${locale}${page}`,
      alternates: { languages: alternateUrls(page) },
    })),
  );
}
