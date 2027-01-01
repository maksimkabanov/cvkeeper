import { SITE_URL } from "./site-url";

/** Of cvkeeper in Cloudflare Web Analytics. Not a secret: the browser sends it with every count. */
const TOKEN = "f4ef02fcf4e2437c9e6ef0af8b0ae605";

/** Addresses that hold a code or data of a user: shared resumes, offers and the signed-in app. */
const PRIVATE_PATH = /^\/([a-z]{2}\/)?([ro]|workplace)(\/|$)/i;

/**
 * Whether Cloudflare may count this page. Its script sends the address of the page and of the one before it, so it stays
 * away from whoever came from a private page of ours. Other hosts (staging, tests, development) are no visits.
 * `opened` is the address the browser loaded: a link inside the site changes the page without loading it.
 */
export function isCountable(opened: string, referrer: string): boolean {
  if (new URL(opened).origin !== SITE_URL) return false;
  return [opened, referrer]
    .filter((address) => address.startsWith(`${SITE_URL}/`))
    .every((address) => !PRIVATE_PATH.test(new URL(address).pathname));
}

/** Loads the script of Cloudflare once; it also counts the pages opened later by links inside the site. */
export function loadCloudflareAnalytics(): void {
  if (document.querySelector("script[data-cf-beacon]")) return;
  const [entry] = performance.getEntriesByType("navigation");
  if (!isCountable(entry?.name ?? location.href, document.referrer)) return;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({ token: TOKEN });
  document.body.append(script);
}
