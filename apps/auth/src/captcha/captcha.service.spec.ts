import { ForbiddenException, Logger } from '@nestjs/common';

import { CaptchaService, readCaptchaConfig } from './captcha.service';

const KEYS = {
  TURNSTILE_SITE_KEY: 'site-key',
  TURNSTILE_SECRET_KEY: 'secret-key',
};

describe('readCaptchaConfig', () => {
  it('is off without keys', () => {
    expect(readCaptchaConfig({})).toBeNull();
    expect(
      readCaptchaConfig({ TURNSTILE_SITE_KEY: '', TURNSTILE_SECRET_KEY: ' ' }),
    ).toBeNull();
  });

  it('reads both keys', () => {
    expect(readCaptchaConfig(KEYS)).toEqual({
      siteKey: 'site-key',
      secretKey: 'secret-key',
    });
  });

  it.each(Object.keys(KEYS))('refuses %s alone', (name) => {
    expect(() => readCaptchaConfig({ [name]: 'key' })).toThrow(/both/);
  });
});

describe('CaptchaService', () => {
  const saved = { ...process.env };
  let fetchMock: jest.SpyInstance;
  let warn: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    Object.assign(process.env, KEYS);
    fetchMock = jest.spyOn(globalThis, 'fetch');
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    for (const name of Object.keys(KEYS)) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  const answer = (body: unknown, status = 200) =>
    fetchMock.mockResolvedValue(Response.json(body, { status }));

  it('lets everyone through when off', async () => {
    for (const name of Object.keys(KEYS)) delete process.env[name];
    const captcha = new CaptchaService();

    expect(captcha.siteKey).toBeNull();
    await expect(captcha.verify(undefined)).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts a token Cloudflare accepts', async () => {
    answer({ success: true });

    await expect(new CaptchaService().verify('token')).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('challenges.cloudflare.com');
    expect(JSON.parse(init.body as string)).toEqual({
      secret: 'secret-key',
      response: 'token',
    });
  });

  it('rejects a missing token without asking Cloudflare', async () => {
    await expect(new CaptchaService().verify(undefined)).rejects.toThrow(
      ForbiddenException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['invalid-input-response', 'timeout-or-duplicate'])(
    'rejects a token refused with %s',
    async (code) => {
      answer({ success: false, 'error-codes': [code] });
      await expect(new CaptchaService().verify('token')).rejects.toThrow(
        ForbiddenException,
      );
    },
  );

  it('lets through with a warning when Cloudflare is unreachable', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));
    await expect(new CaptchaService().verify('token')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it('lets through with a warning when the answer is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));
    await expect(new CaptchaService().verify('token')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it('lets through with an error when our secret is wrong', async () => {
    answer({ success: false, 'error-codes': ['invalid-input-secret'] }, 400);
    await expect(new CaptchaService().verify('token')).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
  });
});
