import { ServiceUnavailableException } from '@nestjs/common';
import { getRendererKey } from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';
import {
  readRendererInternalUrl,
  RendererClient,
  RendererRefusal,
} from './renderer-client';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

describe('readRendererInternalUrl', () => {
  it('has a default outside production only', () => {
    expect(readRendererInternalUrl({})).toBe('http://127.0.0.1:3004');
    expect(() => readRendererInternalUrl({ NODE_ENV: 'production' })).toThrow(
      'RENDERER_INTERNAL_URL',
    );
  });

  it('drops the slash at the end', () => {
    expect(
      readRendererInternalUrl({ RENDERER_INTERNAL_URL: 'http://renderer/' }),
    ).toBe('http://renderer');
  });
});

describe('RendererClient', () => {
  const renderer = jest.spyOn(globalThis, 'fetch');
  const REQUEST = Buffer.from('{"templateId":"classic"}');
  const print = () => new RendererClient().print(REQUEST);

  beforeEach(() => {
    renderer.mockReset();
    jest.mocked(reportError).mockClear();
  });
  afterAll(() => renderer.mockRestore());

  it('sends the request as it is, with the key of the renderer', async () => {
    renderer.mockResolvedValue(
      new Response('%PDF-', { headers: { 'content-disposition': 'x' } }),
    );

    await expect(print()).resolves.toEqual({
      pdf: Buffer.from('%PDF-'),
      disposition: 'x',
    });

    const [url, init] = renderer.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:3004/api/render/pdf');
    expect(init?.headers).toMatchObject({
      Authorization: `Bearer ${getRendererKey()}`,
    });
    expect(init?.body).toEqual(REQUEST);
  });

  it('asks for the page of a shared resume with the same key', async () => {
    renderer.mockResolvedValue(new Response('<html>'));
    const request = { templateId: 'classic', settings: {}, data: {} };

    await expect(new RendererClient().sharedPage(request)).resolves.toBe(
      '<html>',
    );

    const [url, init] = renderer.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:3004/api/render/shared');
    expect(init?.headers).toMatchObject({
      Authorization: `Bearer ${getRendererKey()}`,
    });
    expect(JSON.parse(init?.body as string)).toEqual(request);
  });

  it.each([
    [400, true],
    [404, true],
    [401, false],
    [429, false],
  ])('reports a print refused with %d', async (status, final) => {
    renderer.mockResolvedValue(Response.json({}, { status }));

    await expect(print()).rejects.toMatchObject({ status, final });

    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(new RendererRefusal(status), {
      operation: 'ask-renderer',
    });
  });

  it.each([500, 503])(
    'leaves %d to the renderer, which reports its failures',
    async (status) => {
      renderer.mockResolvedValue(Response.json({}, { status }));

      await expect(print()).rejects.toMatchObject({ status, final: false });

      expect(reportError).not.toHaveBeenCalled();
    },
  );

  it('reports a renderer that does not answer', async () => {
    const error = new TypeError('fetch failed');
    renderer.mockRejectedValue(error);

    await expect(print()).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(reportError).toHaveBeenCalledWith(error, {
      operation: 'ask-renderer',
    });
  });
});
