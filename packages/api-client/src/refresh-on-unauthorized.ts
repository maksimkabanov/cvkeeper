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

/** Name of the lock the tabs of one browser share. */
const REFRESH_LOCK = 'cvkeeper-refresh';

/** A refresh that hangs must not keep the other tabs waiting for long. */
export const REFRESH_TIMEOUT_MS = 15_000;

/**
 * Runs `task` when no other tab is in it. A tab that waited sends the cookie
 * the tab before it has received, not the token that one has used up.
 * Browsers offer locks only to secure pages; elsewhere the task just runs.
 */
async function oneTabAtATime<T>(task: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks;
  return locks ? await locks.request(REFRESH_LOCK, task) : task();
}

/** The 401s whose refresh got no answer about the session. */
const sessionUnknown = new WeakSet<object>();

/**
 * Whether a failed request with a 401 leaves open if there is a session: the
 * refresh failed for another reason, such as an outage.
 */
export function isSessionUnknown(error: unknown): boolean {
  return typeof error === 'object' && error !== null && sessionUnknown.has(error);
}

const lostListeners = new Set<() => void>();

/**
 * Calls `listener` when a refresh is refused: the session has ended, whatever the request was. Returns a function that
 * stops it. Not called for an outage, nor for a 401 that a working session gets, such as for a wrong password.
 */
export function onSessionLost(listener: () => void): () => void {
  lostListeners.add(listener);
  return () => {
    lostListeners.delete(listener);
  };
}

/** Whether a failed refresh was answered that there is no session. */
const isRefused = (failure: unknown): boolean =>
  axios.isAxiosError(failure) && failure.response?.status === 401;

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
 * rotated and a second call with the old token would be rejected. Tabs take
 * turns for the same reason.
 *
 * Installs on the global axios instance by default, which is the one the
 * generated client uses. Returns a function that removes the interceptor.
 */
export function installRefreshOnUnauthorized(
  client: AxiosInstance = axios,
): () => void {
  let pendingRefresh: Promise<void> | null = null;

  const refresh = (): Promise<void> => {
    pendingRefresh ??= oneTabAtATime(() =>
      client.post(REFRESH_URL, undefined, { timeout: REFRESH_TIMEOUT_MS }),
    )
      .then(
        () => undefined,
        (failure: unknown) => {
          if (isRefused(failure)) lostListeners.forEach((listener) => listener());
          throw failure;
        },
      )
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
    } catch (failure) {
      if (!isRefused(failure)) sessionUnknown.add(error);
      // Surface the original 401 so callers show the login form.
      throw error;
    }
    return client.request(config);
  });

  return () => client.interceptors.response.eject(id);
}
