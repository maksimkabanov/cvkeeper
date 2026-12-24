import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  installRefreshOnUnauthorized,
  isSessionUnknown,
  onSessionLost,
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

/** Locks as a browser gives them to its tabs: one holder of a name at a time. */
function fakeLocks() {
  const last = new Map<string, Promise<unknown>>();
  return {
    request: <T>(name: string, task: () => Promise<T>): Promise<T> => {
      const turn = (last.get(name) ?? Promise.resolve()).then(task);
      last.set(
        name,
        turn.catch(() => undefined),
      );
      return turn;
    },
  };
}

describe('installRefreshOnUnauthorized', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lets two tabs refresh one after the other', async () => {
    vi.stubGlobal('navigator', { locks: fakeLocks() });
    // The cookies the tabs share; the server takes each refresh token once
    let refreshCookie = 1;
    let validToken = 1;
    let accessOk = false;
    const tab = () => {
      const client = axios.create({
        adapter: async (config) => {
          const sent = refreshCookie;
          await new Promise((resolve) => setTimeout(resolve, 5));
          let status = accessOk ? 200 : 401;
          if (config.url === REFRESH_URL) {
            status = sent === validToken ? 200 : 401;
            if (status === 200) {
              validToken += 1;
              await new Promise((resolve) => setTimeout(resolve, 5));
              refreshCookie = validToken;
              accessOk = true;
            }
          }
          const response: AxiosResponse = {
            data: null,
            status,
            statusText: String(status),
            headers: {},
            config,
          };
          if (status < 400) return response;
          throw new AxiosError('failed', undefined, config, null, response);
        },
      });
      installRefreshOnUnauthorized(client);
      return client;
    };

    const answers = await Promise.all([tab().get('/api/a'), tab().get('/api/b')]);

    expect(answers.map(({ status }) => status)).toEqual([200, 200]);
    expect(validToken).toBe(3);
  });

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

  it.each([
    [401, false],
    [503, true],
  ])('tells the end of a session from an outage: a refresh with %i', async (status, unknown) => {
    const { client } = createClient((config) => (config.url === REFRESH_URL ? status : 401));

    const error: unknown = await client.get('/api/auth/me').catch((failure: unknown) => failure);
    expect(error).toMatchObject({ response: { status: 401 } });
    expect(isSessionUnknown(error)).toBe(unknown);
  });

  it.each([
    ['the refresh is refused', 401, 1],
    ['the refresh fails for another reason', 503, 0],
    // Such as a wrong password in the settings of the account
    ['the request is refused again with a fresh token', 200, 0],
  ])('tells once that the session is lost: %s', async (_, status, times) => {
    const { client } = createClient((config) => (config.url === REFRESH_URL ? status : 401));
    const lost = vi.fn();
    const stop = onSessionLost(lost);

    await Promise.allSettled([client.get('/api/a'), client.get('/api/b')]);
    expect(lost).toHaveBeenCalledTimes(times);

    stop();
    await client.get('/api/a').catch(() => undefined);
    expect(lost).toHaveBeenCalledTimes(times);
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
