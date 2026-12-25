import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { visitSource } from './site-counts';

const SITE = 'https://site.test';

describe('visitSource', () => {
  it.each([
    ['', '', 'direct'],
    ['', 'https://www.linkedin.com/', 'linkedin'],
    ['', 'https://lnkd.in/abc', 'linkedin'],
    ['', 'android-app://com.linkedin.android/', 'linkedin'],
    ['', 'https://www.google.com.br/', 'google'],
    ['', 'https://mail.google.com/', 'other'],
    ['', 'https://gemini.google.com/app', 'ai'],
    ['', 'https://l.facebook.com/', 'facebook'],
    ['', 'https://t.co/abc', 'x'],
    ['', 'https://notlinkedin.com/', 'other'],
    ['?utm_source=LinkedIn', '', 'linkedin'],
    ['?utm_source=chatgpt.com', '', 'ai'],
    // The link says more than the page it was opened from
    ['?utm_source=telegram', 'https://www.google.com/', 'telegram'],
    ['?utm_source=made-up', 'https://www.google.com/', 'google'],
    ['?utm_source=ivan@example.com', '', 'other'],
  ])('%s from "%s" is %s', (query, referrer, source) => {
    expect(visitSource(`${SITE}/en${query}`, referrer)).toBe(source);
  });

  it('is no visit from a page of ours', () => {
    expect(visitSource(`${SITE}/en?utm_source=linkedin`, `${SITE}/faq`)).toBeUndefined();
  });
});

describe('counting', () => {
  const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
  const listeners: (() => void)[] = [];

  /** Loads the module anew, as a page does. */
  const page = async ({ type = 'navigate', path = '/en', prerendering = false, webdriver = false } = {}) => {
    vi.stubGlobal('performance', {
      getEntriesByType: () => [{ type, name: SITE + path }],
    });
    vi.stubGlobal('location', { href: SITE + path });
    vi.stubGlobal('navigator', { webdriver });
    vi.stubGlobal('document', {
      referrer: '',
      prerendering,
      addEventListener: (_: string, listener: () => void) => listeners.push(listener),
    });
    vi.resetModules();
    return import('./site-counts');
  };

  beforeEach(() => {
    fetchMock.mockClear();
    listeners.length = 0;
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends one word, without cookies, once a page load', async () => {
    const { countVisit } = await page();
    countVisit();
    countVisit();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/site-counts/visits',
      expect.objectContaining({ body: '{"source":"direct"}', credentials: 'omit' }),
    );
  });

  it.each([
    ['a reload', { type: 'reload' }],
    ['"back"', { type: 'back_forward' }],
    ['a test browser', { webdriver: true }],
    ['the way on from a shared resume', { path: '/r/secret' }],
    ['the way on from an offer', { path: '/o/secret' }],
  ])('does not count %s as a visit', async (_, options) => {
    (await page(options)).countVisit();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['/workplace/register', 0],
    ['/workplace/login', 1],
  ])('counts the sign-up form after a reload of %s %i times', async (path, times) => {
    (await page({ type: 'reload', path })).countSignUpForm();
    expect(fetchMock).toHaveBeenCalledTimes(times);
  });

  it('counts a page opened ahead once someone looks at it', async () => {
    (await page({ prerendering: true })).countSignUpForm();
    expect(fetchMock).not.toHaveBeenCalled();
    listeners.forEach((listener) => listener());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('never disturbs the page', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const { countVisit, countSignUpForm } = await page();
    expect(countVisit).not.toThrow();
    vi.stubGlobal('performance', {});
    expect(countSignUpForm).not.toThrow();
  });
});
