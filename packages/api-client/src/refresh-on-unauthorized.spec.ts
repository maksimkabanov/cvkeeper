import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { describe, expect, it } from 'vitest';
import {
  installRefreshOnUnauthorized,
  REFRESH_URL,
} from './refresh-on-unauthorized';

type Handler = (config: InternalAxiosRequestConfig) => number;

/**
 * Builds an axios instance whose adapter answers with the status the handler
 * returns for each request, and records every requested URL.
 */
function createClient(handler: Handler) {
  const calls: string[] = [];
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config.url ?? '');
    const status = handler(config);
    const response: AxiosResponse = {
      data: { url: config.url },
      status,
      statusText: String(status),
      headers: {},
      config,
    };
    if (status >= 400) {
      throw new AxiosError(
        `Request failed with status ${status}`,
        undefined,
        config,
        null,
        response,
      );
    }
    return response;
  };
  const client = axios.create({ adapter, headers: new AxiosHeaders() });
  installRefreshOnUnauthorized(client);
  return { client, calls };
}

describe('installRefreshOnUnauthorized', () => {
  it('refreshes and retries a request that failed with 401', async () => {
    let refreshed = false;
    const { client, calls } = createClient((config) => {
      if (config.url === REFRESH_URL) {
        refreshed = true;
        return 200;
      }
      return refreshed ? 200 : 401;
    });

    const response = await client.get('/api/profile-data');

    expect(response.status).toBe(200);
    expect(calls).toEqual([
      '/api/profile-data',
      REFRESH_URL,
      '/api/profile-data',
    ]);
  });

  it('shares one refresh call between concurrent 401s', async () => {
    let refreshed = false;
    const { client, calls } = createClient((config) => {
      if (config.url === REFRESH_URL) {
        refreshed = true;
        return 200;
      }
      return refreshed ? 200 : 401;
    });

    await Promise.all([client.get('/api/a'), client.get('/api/b')]);

    expect(calls.filter((url) => url === REFRESH_URL)).toHaveLength(1);
  });

  it('rejects with the original 401 when refresh fails', async () => {
    const { client, calls } = createClient(() => 401);

    await expect(client.get('/api/auth/me')).rejects.toMatchObject({
      response: { status: 401, data: { url: '/api/auth/me' } },
    });
    expect(calls).toEqual(['/api/auth/me', REFRESH_URL]);
  });

  it('retries a request only once', async () => {
    const { client, calls } = createClient((config) =>
      config.url === REFRESH_URL ? 200 : 401,
    );

    await expect(client.get('/api/a')).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(calls).toEqual(['/api/a', REFRESH_URL, '/api/a']);
  });

  it.each(['/api/auth/login', '/api/auth/register', '/api/auth/logout'])(
    'does not refresh on 401 from %s',
    async (url) => {
      const { client, calls } = createClient(() => 401);

      await expect(client.post(url)).rejects.toMatchObject({
        response: { status: 401 },
      });
      expect(calls).toEqual([url]);
    },
  );

  it('passes non-401 errors through untouched', async () => {
    const { client, calls } = createClient(() => 500);

    await expect(client.get('/api/a')).rejects.toMatchObject({
      response: { status: 500 },
    });
    expect(calls).toEqual(['/api/a']);
  });
});
