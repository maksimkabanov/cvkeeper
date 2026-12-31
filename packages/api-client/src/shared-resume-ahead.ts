/** What the api answers to a reader: the page, or the time left. */
export type SharedResumeAnswer = { html?: string; waitSeconds?: number };

/** The request that was sent while the page was still loading its code. */
type Ahead = {
  code: string;
  ticket: string;
  /** `undefined` for a refusal or a failure: ask again to learn which. */
  answer: Promise<SharedResumeAnswer | undefined>;
  abort: () => void;
};

type AheadWindow = { cvkeeperAhead?: Ahead };

/** Where the place of a reader is kept, see `openSharedResume`. */
export const placeKey = (code: string) => `cvkeeper:turn:${code}`;

/**
 * What the api knows the link of a page by: the code in `/r/<code>`, or
 * `<handle>~<name>` for `/r/<handle>/<name>`. Goes into the page as text too,
 * see `ask`.
 */
export function sharedKeyOf(pathname: string): string | undefined {
  const found = /^\/r\/([^/]+)(?:\/([^/]+))?\/?$/.exec(pathname);
  return found?.[2] ? `${found[1]}~${found[2]}` : found?.[1];
}

/**
 * Runs in the page as text, before any other code: it must use nothing from
 * outside of it, and nothing old browsers lack.
 */
function ask(keyOf: typeof sharedKeyOf, keyPrefix: string, timeoutMs: number): void {
  const code = keyOf(location.pathname);
  if (!code) return;
  let ticket: unknown;
  try {
    // After a reload the reader goes on with the same place
    ticket = (JSON.parse(sessionStorage.getItem(keyPrefix + code) || '{}') as { ticket?: unknown })
      .ticket;
  } catch {
    // No storage: a new place
  }
  const mine = typeof ticket === 'string' ? ticket : crypto.randomUUID();
  const left = new AbortController();
  setTimeout(() => left.abort(), timeoutMs);
  (window as AheadWindow).cvkeeperAhead = {
    code,
    ticket: mine,
    answer: fetch(`/api/shared-resumes/${code}?ticket=${encodeURIComponent(mine)}`, {
      signal: left.signal,
    })
      .then((response) =>
        response.ok ? (response.json() as Promise<SharedResumeAnswer>) : undefined,
      )
      .catch(() => undefined),
    abort: () => left.abort(),
  };
}

/**
 * An inline script for the page of a shared resume. It asks for the resume at
 * once, not after the code of the page is loaded and started;
 * `openSharedResume` takes the answer.
 */
export const ASK_AHEAD_SCRIPT = `(${ask.toString()})(${sharedKeyOf.toString()},${JSON.stringify(placeKey(''))},30000)`;

/** The request of the script, for the first who asks: a retry needs a new one. */
export function takeAhead(code: string): Ahead | undefined {
  const page = globalThis as AheadWindow;
  const ahead = page.cvkeeperAhead;
  delete page.cvkeeperAhead;
  return ahead?.code === code ? ahead : undefined;
}
