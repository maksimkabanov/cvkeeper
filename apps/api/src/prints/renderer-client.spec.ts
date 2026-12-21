import { readRendererInternalUrl } from './renderer-client';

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
