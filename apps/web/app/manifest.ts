import type { MetadataRoute } from "next";
import icon192 from "../assets/icons/192.png";
import icon512 from "../assets/icons/512.png";
import maskable512 from "../assets/icons/maskable-512.png";
import { SITE_NAME } from "../lib/site";

/** Gives Android and Chrome the large icons, for a home screen or a bookmark. The site stays a page of the browser. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    start_url: "/",
    display: "browser",
    background_color: "#eff5f3",
    theme_color: "#eff5f3",
    icons: [
      { src: icon192.src, sizes: "192x192", type: "image/png" },
      { src: icon512.src, sizes: "512x512", type: "image/png" },
      {
        src: maskable512.src,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
