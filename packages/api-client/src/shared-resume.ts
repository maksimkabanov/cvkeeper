import axios, { type AxiosInstance, type AxiosError } from 'axios';
import { placeKey, type SharedResumeAnswer, takeAhead } from './shared-resume-ahead';
import { nextNotice, type WaitNotice } from './wait-notice';

/** The api answers a reader who waits within 15 seconds. */
const ANSWER_TIMEOUT_MS = 30_000;

/** Below the 15 seconds the place of a reader who is away is kept. */
const LOST_RETRY_MS = 2_000;

/** Requests in a row without an answer before the reader is told. */
const LOST_MAX = 10;

/** The `ThrottlerGuard` of the api counts the requests of a minute. */
const BUSY_RETRY_SECONDS = 60;

/** What survives a reload: the place in the queue and what the reader was told. */
type Place = { ticket: string; notice?: number };

type Waiting = {
  client: AxiosInstance;
  signal: AbortSignal;
  onNotice: (notice: WaitNotice) => void;
};

/**
 * Asks for the page of a shared resume until it is there, waiting for a turn
 * when the service is busy. Goes on with the request of `ASK_AHEAD_SCRIPT` when
 * the page has sent one. Rejects when the api refuses, or does not answer
 * for a while.
 */
export const openSharedResume = (code: string, waiting: Waiting): Promise<string> =>
  openPage(`/api/shared-resumes/${code}`, { key: placeKey(code), ahead: takeAhead(code) }, waiting);

/** Reads an offer, through full minutes and lost connections as `openSharedResume` does. */
export const readOffer = <T>(
  code: string,
  { client, signal, onNotice }: Waiting,
): Promise<T> =>
  inTurn<T>(
    async () => {
      const { data } = await client.get<T>(`/api/shared-offers/${code}`, {
        signal,
        timeout: ANSWER_TIMEOUT_MS,
      });
      return { done: data };
    },
    { signal, onNotice },
  );

/** The same as `openSharedResume` for the resume of a person in an offer. */
export const openOfferResume = (
  code: string,
  personId: string,
  waiting: Waiting,
): Promise<string> =>
  openPage(
    `/api/shared-offers/${code}/people/${personId}`,
    { key: placeKey(`${code}:${personId}`) },
    waiting,
  );

async function openPage(
  address: string,
  { key, ahead }: { key: string; ahead?: ReturnType<typeof takeAhead> },
  { client, signal, onNotice }: Waiting,
): Promise<string> {
  const place = storedPlace(key) ?? { ticket: ahead?.ticket ?? crypto.randomUUID() };
  // Whoever leaves gives up the place, also in this request
  if (ahead) signal.addEventListener('abort', ahead.abort, { once: true });
  store(key, place);
  // After a reload it goes on with what was on the screen
  onNotice(place.notice);
  const askAgain = async () => {
    const { data } = await client.get<SharedResumeAnswer>(address, {
      params: { ticket: place.ticket },
      signal,
      timeout: ANSWER_TIMEOUT_MS,
    });
    return data;
  };
  try {
    const html = await inTurn<string>(
      async () => {
        const first = await ahead?.answer;
        ahead = undefined;
        const data = first ?? (await askAgain());
        return data.html === undefined ? { left: data.waitSeconds ?? 0 } : { done: data.html };
      },
      {
        signal,
        shown: place.notice,
        onNotice: (notice) => {
          place.notice = notice;
          store(key, place);
          onNotice(notice);
        },
      },
    );
    store(key, undefined);
    return html;
  } catch (error) {
    // Whoever reloads or leaves keeps the place; a refusal ends the wait
    if (!signal.aborted) store(key, undefined);
    throw error;
  }
}

/** The address of the PDF of a shared resume, once the PDF is made. Waits and rejects as the page does. */
export const sharedPdfAddress = (code: string, waiting: Waiting): Promise<string> =>
  fileAddress(`/api/shared-resumes/${code}/pdf`, waiting);

/** The same for a person in an offer. */
export const offerPdfAddress = (
  code: string,
  personId: string,
  waiting: Waiting,
): Promise<string> => fileAddress(`/api/shared-offers/${code}/people/${personId}/pdf`, waiting);

/** The same for the PDFs of all people of an offer in one ZIP. */
export const offerArchiveAddress = (code: string, waiting: Waiting): Promise<string> =>
  fileAddress(`/api/shared-offers/${code}/archive`, waiting);

async function fileAddress(
  address: string,
  { client, signal, onNotice }: Waiting,
): Promise<string> {
  return inTurn<string>(
    async () => {
      const { data } = await client.post<{ ready: boolean; waitSeconds?: number }>(
        address,
        undefined,
        { signal, timeout: ANSWER_TIMEOUT_MS },
      );
      return data.ready ? { done: address } : { left: data.waitSeconds ?? 0 };
    },
    { signal, onNotice },
  );
}

/** Repeats `ask` until it is done, through full minutes and lost connections. */
async function inTurn<T>(
  ask: () => Promise<{ done: T } | { left: number }>,
  { signal, shown, onNotice }: Omit<Waiting, 'client'> & { shown?: WaitNotice },
): Promise<T> {
  const started = Date.now();
  let notice = shown;
  let lost = 0;
  const tell = (left: number) => {
    notice = nextNotice(notice, { waited: (Date.now() - started) / 1000, left });
    onNotice(notice);
  };
  for (;;) {
    try {
      const answer = await ask();
      if ('done' in answer) return answer.done;
      lost = 0;
      tell(answer.left);
    } catch (error) {
      if (signal.aborted || !axios.isAxiosError(error)) throw error;
      if (error.response?.status === 429) {
        const seconds = retryAfter(error);
        tell(seconds);
        await pause(seconds * 1000, signal);
      } else if (isLost(error) && ++lost < LOST_MAX) {
        await pause(LOST_RETRY_MS, signal);
      } else {
        throw error;
      }
    }
  }
}

/** No answer at all, or one of the gateway while the api is away. */
function isLost({ response }: AxiosError): boolean {
  if (!response) return true;
  const { status, data } = response;
  // The api puts `statusCode` into its own refusals
  const ofApi = typeof data === 'object' && data !== null && 'statusCode' in data;
  return status >= 502 && status <= 504 && !ofApi;
}

function retryAfter({ response }: AxiosError): number {
  const seconds = Number(response?.headers['retry-after']);
  return seconds > 0 ? seconds : BUSY_RETRY_SECONDS;
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop, { once: true });
  });
}

/** Without a storage (some private windows) a reload only loses the place. */
function storedPlace(key: string): Place | undefined {
  try {
    const { ticket, notice } = JSON.parse(sessionStorage.getItem(key) ?? '{}') as Partial<Place>;
    if (typeof ticket !== 'string') return undefined;
    return { ticket, ...(typeof notice === 'number' && { notice }) };
  } catch {
    return undefined;
  }
}

function store(key: string, place: Place | undefined): void {
  try {
    if (place) sessionStorage.setItem(key, JSON.stringify(place));
    else sessionStorage.removeItem(key);
  } catch {
    // See `storedPlace`
  }
}
