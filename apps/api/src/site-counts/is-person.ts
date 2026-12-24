import type { IncomingHttpHeaders } from 'node:http';

/** Programs that run the scripts of a page and say who they are. Cubot makes phones. */
const BOT =
  /(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|scrap|python|curl|wget|axios|node-fetch/i;

/**
 * Whether a request looks like a person's browser on a page of ours. The
 * browser type is only looked at, never stored.
 */
export function isPerson(headers: IncomingHttpHeaders): boolean {
  const browser = headers['user-agent'];
  // Browsers before 2023 do not send it
  const from = headers['sec-fetch-site'] ?? 'same-origin';
  return !!browser && !BOT.test(browser) && from === 'same-origin';
}
