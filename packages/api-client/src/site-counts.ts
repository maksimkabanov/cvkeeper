import type { SiteCountsService } from './generated';

export type VisitSource = Parameters<typeof SiteCountsService.siteCountsControllerVisit>[0]['source'];

/** Names of a source in `utm_source`, its sites (with their subdomains) and Android apps. */
const SOURCES: [VisitSource, string[]][] = [
  ['linkedin', ['linkedin', 'linkedin.com', 'lnkd.in', 'com.linkedin.android']],
  // Before the search engines: Gemini and Copilot are at their sites
  [
    'ai',
    ['chatgpt', 'chatgpt.com', 'openai.com', 'perplexity', 'perplexity.ai', 'claude.ai', 'gemini.google.com', 'copilot.microsoft.com'],
  ],
  ['google', ['google', 'com.google.android.googlequicksearchbox']],
  [
    'otherSearch',
    ['bing', 'bing.com', 'duckduckgo.com', 'yandex.ru', 'yandex.com', 'ya.ru', 'search.yahoo.com', 'search.brave.com', 'ecosia.org', 'qwant.com', 'baidu.com'],
  ],
  ['facebook', ['facebook', 'facebook.com', 'com.facebook.katana', 'messenger.com']],
  ['instagram', ['instagram', 'instagram.com', 'com.instagram.android']],
  ['x', ['x', 'twitter', 'x.com', 'twitter.com', 't.co', 'com.twitter.android']],
  ['reddit', ['reddit', 'reddit.com', 'com.reddit.frontpage']],
  ['telegram', ['telegram', 'telegram.org', 't.me', 'org.telegram.messenger']],
  ['whatsapp', ['whatsapp', 'whatsapp.com', 'wa.me', 'com.whatsapp']],
  ['youtube', ['youtube', 'youtube.com', 'youtu.be']],
  ['github', ['github', 'github.com']],
];

/** Google has a site for every country; its mail and documents are not the search. */
const GOOGLE_SEARCH = /^(www\.)?google(\.[a-z]{2,3}){1,2}$/;

function knownSource(name: string): VisitSource | undefined {
  if (GOOGLE_SEARCH.test(name)) return 'google';
  return SOURCES.find(([, names]) =>
    names.some((known) => name === known || (known.includes('.') && name.endsWith(`.${known}`))),
  )?.[0];
}

/**
 * Where a visit came from, as one word of a fixed list: the site that linked to us or `utm_source` of the link.
 * `undefined` when the link was on a page of ours, so this is no new visit.
 */
export function visitSource(address: string, referrer: string): VisitSource | undefined {
  const { origin, searchParams } = new URL(address);
  const named = searchParams.get('utm_source')?.trim().toLowerCase();
  let site: string | undefined;
  if (referrer) {
    const from = new URL(referrer);
    if (from.origin === origin) return undefined;
    site = from.hostname;
  }
  const names = [named, site].filter((name) => !!name) as string[];
  if (names.length === 0) return 'direct';
  return names.map(knownSource).find((source) => source) ?? 'other';
}

const counted = new Set<string>();

/**
 * Sends one event a page load, without cookies. `body` returns nothing when there is nothing to count. Nobody waits for
 * the answer and a failure is dropped: a count must never disturb a page.
 */
function count(
  route: 'visits' | 'sign-up-forms',
  body: (opened?: PerformanceNavigationTiming) => object | undefined,
): void {
  if (counted.has(route)) return;
  counted.add(route);
  const send = () => {
    try {
      const [opened] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (navigator.webdriver) return;
      const data = body(opened);
      if (!data) return;
      void fetch(`/api/site-counts/${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      // A browser that lacks something, or a referrer that is no address
    }
  };
  // Chrome may open a page ahead that nobody looks at in the end
  if ((document as { prerendering?: boolean }).prerendering) {
    document.addEventListener('prerenderingchange', send, { once: true });
  } else send();
}

/** The path a reload or "back" showed again; `undefined` when the page was opened anew. */
const shownAgain = (opened?: PerformanceNavigationTiming) =>
  opened && opened.type !== 'navigate' ? new URL(opened.name).pathname : undefined;

/** Counts that someone came to the site. Whoever goes on to it from a shared resume or an offer came to that. */
export const countVisit = (): void =>
  count('visits', (opened) => {
    if (shownAgain(opened)) return undefined;
    if (opened && /^\/[ro]\//.test(new URL(opened.name).pathname)) return undefined;
    const source = visitSource(location.href, document.referrer);
    return source && { source };
  });

/** Counts that the sign-up form was opened, also from a sign-in form that was reloaded before. */
export const countSignUpForm = (): void =>
  count('sign-up-forms', (opened) =>
    shownAgain(opened)?.replace(/\/+$/, '').endsWith('/register') ? undefined : {},
  );
