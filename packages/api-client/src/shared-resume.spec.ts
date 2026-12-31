import axios, { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  offerArchiveAddress,
  offerPdfAddress,
  openOfferResume,
  openSharedResume,
  readOffer,
  sharedPdfAddress,
} from './shared-resume';
import { ASK_AHEAD_SCRIPT } from './shared-resume-ahead';

const refusal = (status: number, data?: unknown, headers = {}) =>
  new AxiosError('refused', undefined, undefined, undefined, {
    status,
    statusText: '',
    headers,
    data,
    config: { headers: new AxiosHeaders() },
  });
const page = { data: { html: '<p>' } };
const wait = (waitSeconds: number) => ({ data: { waitSeconds } });

describe('openSharedResume', () => {
  const client = axios.create();
  const get = vi.spyOn(client, 'get');
  let stored: Map<string, string>;
  let notices: unknown[];

  const open = (signal = new AbortController().signal) =>
    openSharedResume('abc', { client, signal, onNotice: (notice) => notices.push(notice) }).catch(
      (error: unknown) => ({ error }),
    );
  /** The answer comes after `ms`, as that of the long poll does. */
  const after = (ms: number, answer: object) => () =>
    new Promise<never>((resolve) => setTimeout(() => resolve(answer as never), ms));
  const tickets = () =>
    get.mock.calls.map(([, config]) => (config?.params as { ticket: string }).ticket);

  beforeEach(() => {
    vi.useFakeTimers();
    get.mockReset();
    stored = new Map();
    notices = [];
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('waits with one ticket, tells the time and forgets the place at the end', async () => {
    get
      .mockImplementationOnce(after(3_000, wait(100)))
      .mockImplementationOnce(after(15_000, wait(300)))
      .mockResolvedValueOnce(page);
    const opened = open();
    await vi.runAllTimersAsync();
    await expect(opened).resolves.toBe('<p>');
    expect(notices).toEqual([undefined, 2, 2]);
    expect(new Set(tickets()).size).toBe(1);
    expect(stored.size).toBe(0);
  });

  it('goes on after a reload with the same place and notice', async () => {
    get.mockImplementationOnce(after(3_000, wait(100))).mockReturnValue(new Promise(() => {}));
    const reloaded = new AbortController();
    void open(reloaded.signal);
    await vi.advanceTimersByTimeAsync(3_000);
    reloaded.abort();

    notices = [];
    get.mockResolvedValue(page);
    await expect(open()).resolves.toBe('<p>');
    expect(notices).toEqual([2]);
    expect(new Set(tickets()).size).toBe(1);
  });

  it.each([
    ['a lost connection', new AxiosError('Network Error')],
    ['an answer of the gateway', refusal(502, '<html>')],
    ['too many requests', refusal(429, { statusCode: 429 }, { 'retry-after': '7' })],
  ])('goes on after %s', async (_what, error) => {
    get.mockRejectedValueOnce(error).mockResolvedValueOnce(page);
    const opened = open();
    await vi.runAllTimersAsync();
    await expect(opened).resolves.toBe('<p>');
  });

  it.each([
    ['a closed link', refusal(404, { statusCode: 404 }), 1],
    ['a page that cannot be made', refusal(503, { statusCode: 503 }), 1],
    ['a service that is away for long', new AxiosError('Network Error'), 10],
  ])('gives up at %s', async (_what, error, requests) => {
    get.mockRejectedValue(error);
    const opened = open();
    await vi.runAllTimersAsync();
    await expect(opened).resolves.toEqual({ error });
    expect(get).toHaveBeenCalledTimes(requests);
    expect(stored.size).toBe(0);
  });

  describe('after the script of the page has asked', () => {
    const fetched = vi.fn();
    const runScript = (pathname = '/r/abc') => {
      vi.stubGlobal('window', globalThis);
      vi.stubGlobal('location', { pathname });
      vi.stubGlobal('fetch', fetched);
      // As a browser does: the text alone, without this module
      new Function(ASK_AHEAD_SCRIPT)();
    };
    const askedTicket = () =>
      new URL(fetched.mock.calls[0]?.[0] as string, 'http://site').searchParams.get('ticket');
    beforeEach(() => {
      fetched.mockReset();
    });

    it('takes its answer and asks no second time', async () => {
      fetched.mockResolvedValue(Response.json({ html: '<p>' }));
      runScript();
      await expect(open()).resolves.toBe('<p>');
      expect(get).not.toHaveBeenCalled();
      // The answer is not kept for a retry: the link may be closed by then
      get.mockResolvedValue({ data: { html: '<b>' } });
      await expect(open()).resolves.toBe('<b>');
    });

    it.each([
      ['/r/abc', '/api/shared-resumes/abc'],
      ['/r/abc/', '/api/shared-resumes/abc'],
      ['/r/jane-doe/backend', '/api/shared-resumes/jane-doe~backend'],
    ])('asks for the link at %s', (pathname, asked) => {
      fetched.mockResolvedValue(Response.json({ html: '<p>' }));
      runScript(pathname);
      expect(fetched.mock.calls[0]?.[0]).toMatch(new RegExp(`^${asked}\\?`));
    });

    it('keeps the place when it has to wait', async () => {
      stored.set('cvkeeper:turn:abc', JSON.stringify({ ticket: 'mine' }));
      fetched.mockResolvedValue(Response.json({ waitSeconds: 100 }));
      get.mockResolvedValue(page);
      runScript();
      await expect(open()).resolves.toBe('<p>');
      expect([askedTicket(), ...tickets()]).toEqual(['mine', 'mine']);
    });

    it('waits with the ticket of the script on a first visit', async () => {
      fetched.mockResolvedValue(Response.json({ waitSeconds: 100 }));
      get.mockResolvedValue(page);
      runScript();
      await open();
      expect(tickets()).toEqual([askedTicket()]);
    });

    it.each([
      ['a refusal', () => Promise.resolve(Response.json({}, { status: 401 }))],
      ['a lost connection', () => Promise.reject(new TypeError('Failed to fetch'))],
      ['a page of a proxy', () => Promise.resolve(new Response('<html>'))],
    ])('asks again after %s', async (_what, answer) => {
      fetched.mockImplementation(answer);
      get.mockResolvedValue(page);
      runScript();
      await expect(open()).resolves.toBe('<p>');
    });
  });

  it('works where nothing can be stored', async () => {
    vi.stubGlobal('sessionStorage', undefined);
    get.mockResolvedValueOnce(page);
    await expect(open()).resolves.toBe('<p>');
  });
});

describe('sharedPdfAddress', () => {
  it('waits until the PDF is made and tells the time', async () => {
    vi.useFakeTimers();
    const client = axios.create();
    const later = (data: object) => () =>
      new Promise<never>((resolve) => setTimeout(() => resolve({ data } as never), 5_000));
    const post = vi
      .spyOn(client, 'post')
      .mockImplementationOnce(later({ ready: false, waitSeconds: 90 }))
      .mockImplementationOnce(later({ ready: true }));
    const onNotice = vi.fn();
    const address = sharedPdfAddress('abc', {
      client,
      signal: new AbortController().signal,
      onNotice,
    });
    await vi.runAllTimersAsync();
    await expect(address).resolves.toBe('/api/shared-resumes/abc/pdf');
    expect(post).toHaveBeenCalledTimes(2);
    expect(onNotice.mock.calls).toEqual([[2]]);
    vi.useRealTimers();
  });
});

describe('offers', () => {
  const client = axios.create();
  const waiting = { client, signal: new AbortController().signal, onNotice: () => {} };

  it('are asked for again after a full minute', async () => {
    vi.useFakeTimers();
    const get = vi
      .spyOn(client, 'get')
      .mockRejectedValueOnce(refusal(429, undefined, { 'retry-after': '20' }))
      .mockResolvedValueOnce({ data: { title: 'Team' } });
    const offer = readOffer('abc', waiting);
    await vi.runAllTimersAsync();
    await expect(offer).resolves.toEqual({ title: 'Team' });
    expect(get.mock.lastCall?.[0]).toBe('/api/shared-offers/abc');
    vi.useRealTimers();
  });

  it('open the resume of the person asked for', async () => {
    const get = vi.spyOn(client, 'get').mockResolvedValue(page);
    await expect(openOfferResume('abc', 'p1', waiting)).resolves.toBe('<p>');
    expect(get.mock.calls[0]?.[0]).toBe('/api/shared-offers/abc/people/p1');
  });

  it.each([
    ['one PDF', () => offerPdfAddress('abc', 'p1', waiting), '/people/p1/pdf'],
    ['all PDFs', () => offerArchiveAddress('abc', waiting), '/archive'],
  ])('have %s made and tell its address', async (_what, addressOf, end) => {
    const post = vi.spyOn(client, 'post').mockResolvedValue({ data: { ready: true } });
    await expect(addressOf()).resolves.toBe(`/api/shared-offers/abc${end}`);
    expect(post.mock.lastCall?.[0]).toBe(`/api/shared-offers/abc${end}`);
  });
});
