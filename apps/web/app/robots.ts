import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The signed-in app and the API have nothing to index.
      disallow: ["/api/", "/workplace", "/*/workplace"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
