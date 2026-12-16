import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // The signed-in app and the API have nothing to index.
        disallow: ["/api/", "/workplace", "/*/workplace"],
      },
      {
        // They read a page to show a preview of its link, and the workplace has one too.
        userAgent: ["Twitterbot", "facebookexternalhit", "LinkedInBot"],
        allow: "/",
        disallow: "/api/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
