import { readApiInternalUrl } from './internal-api.service';

describe('readApiInternalUrl', () => {
  it('is required in production and has a local default elsewhere', () => {
    expect(() => readApiInternalUrl({ NODE_ENV: 'production' })).toThrow(
      'API_INTERNAL_URL',
    );
    expect(readApiInternalUrl({})).toBe('http://127.0.0.1:3002');
    expect(readApiInternalUrl({ API_INTERNAL_URL: 'http://api:3002/' })).toBe(
      'http://api:3002',
    );
  });
});
