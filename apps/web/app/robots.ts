import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/site";

/** The pictures of link previews are there; what must not be listed says so in a header. */
const SHARED = "/api/shared-resumes/";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", SHARED],
        // The signed-in app and the API have nothing to index.
        disallow: ["/api/", "/workplace", "/*/workplace"],
      },
      {
        // They read a page to show a preview of its link, and the workplace has one too.
        userAgent: ["Twitterbot", "facebookexternalhit", "LinkedInBot"],
        allow: ["/", SHARED],
        disallow: "/api/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
