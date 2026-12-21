import { ServiceUnavailableException } from '@nestjs/common';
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
  const print = () => new RendererClient().print('token', {});

  beforeEach(() => {
    renderer.mockReset();
    jest.mocked(reportError).mockClear();
  });
  afterAll(() => renderer.mockRestore());

  it.each([400, 401, 404])(
    'reports a print refused with %d',
    async (status) => {
      renderer.mockResolvedValue(Response.json({}, { status }));

      await expect(print()).rejects.toBeInstanceOf(RendererRefusal);

      expect(reportError).toHaveBeenCalledTimes(1);
      expect(reportError).toHaveBeenCalledWith(
        new Error(`renderer answered ${status}`),
        { operation: 'ask-renderer' },
      );
    },
  );

  it.each([429, 500, 503])(
    'leaves %d to the renderer, which reports its failures',
    async (status) => {
      renderer.mockResolvedValue(Response.json({}, { status }));

      await expect(print()).rejects.toBeInstanceOf(RendererRefusal);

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
