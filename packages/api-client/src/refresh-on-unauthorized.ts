import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

export const REFRESH_URL = '/api/auth/refresh';

// A 401 from these endpoints means bad credentials or a dead session,
// not an expired access token, so refreshing would not help (and refreshing
// on a failed refresh would loop).
const NO_REFRESH_PATHS = [
  REFRESH_URL,
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
];

type RetriableConfig = InternalAxiosRequestConfig & { _authRetried?: boolean };

function isNoRefreshPath(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.split('?')[0] ?? url;
  return NO_REFRESH_PATHS.some((p) => path.endsWith(p));
}

/**
 * When a request fails with 401, call the auth refresh endpoint once
 * (the refresh token travels in its httpOnly cookie) and retry the request.
 * Concurrent 401s share a single refresh call, because refresh tokens are
 * rotated and a second call with the old token would be rejected.
 *
 * Installs on the global axios instance by default, which is the one the
 * generated client uses. Returns a function that removes the interceptor.
 */
export function installRefreshOnUnauthorized(
  client: AxiosInstance = axios,
): () => void {
  let pendingRefresh: Promise<void> | null = null;

  const refresh = (): Promise<void> => {
    pendingRefresh ??= client
      .post(REFRESH_URL)
      .then(() => undefined)
      .finally(() => {
        pendingRefresh = null;
      });
    return pendingRefresh;
  };

  const id = client.interceptors.response.use(undefined, async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error;
    }
    const config = error.config as RetriableConfig | undefined;
    if (!config || config._authRetried || isNoRefreshPath(config.url)) {
      throw error;
    }

    config._authRetried = true;
    try {
      await refresh();
    } catch {
      // Refresh failed: surface the original 401 so callers show the login form.
      throw error;
    }
    return client.request(config);
  });

  return () => client.interceptors.response.eject(id);
}
