import axios, { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openSharedResume, sharedPdfAddress } from './shared-resume';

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
