import axios, { AxiosError, type AxiosAdapter } from "axios";
import { installRefreshOnUnauthorized, REFRESH_URL } from "@repo/api-client/refresh-on-unauthorized";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAccount, RETRY_DELAY_MS } from "./load-account";

const account = { admin: false };

/** Answers `/me` with these statuses in turn, the last one again and again; 0 is no answer. */
function serve(statuses: number[], refresh = 401) {
  const left = [...statuses];
  const me = vi.fn(() => (left.length > 1 ? left.shift() : left[0]) ?? 0);
  const adapter: AxiosAdapter = async (config) => {
    const status = config.url === REFRESH_URL ? refresh : me();
    const response = { data: account, status, statusText: "", headers: {}, config };
    if (status === 200) return response;
    throw new AxiosError("failed", undefined, config, null, status === 0 ? undefined : response);
  };
  axios.defaults.adapter = adapter;
  return me;
}

describe("loadAccount", () => {
  const usual = axios.defaults.adapter;
  let uninstall: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    uninstall = installRefreshOnUnauthorized();
  });
  afterEach(() => {
    vi.useRealTimers();
    uninstall();
    axios.defaults.adapter = usual;
  });

  it.each([
    ["without a session", 401],
    ["whose account was deleted", 404],
  ])("tells a visitor %s at once", async (_name, status) => {
    serve([status]);
    const onLost = vi.fn();
    expect(await loadAccount(new AbortController().signal, onLost)).toBeUndefined();
    expect(onLost).not.toHaveBeenCalled();
  });

  it.each([
    ["no connection", 0, 401],
    ["a service that is away", 503, 401],
    ["too many requests", 429, 401],
    ["a refresh without an answer", 401, 503],
  ])("asks again after %s instead of ending the session", async (_name, status, refresh) => {
    serve([status, status, 200], refresh);
    const onLost = vi.fn();
    const loading = loadAccount(new AbortController().signal, onLost);
    await vi.advanceTimersByTimeAsync(2 * RETRY_DELAY_MS);
    expect(await loading).toEqual(account);
    expect(onLost.mock.calls).toEqual([[1], [2]]);
  });

  it("stops asking once the page is gone", async () => {
    const me = serve([503]);
    const page = new AbortController();
    const loading = loadAccount(page.signal, () => page.abort());
    const stopped = expect(loading).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(5 * RETRY_DELAY_MS);
    await stopped;
    expect(me).toHaveBeenCalledOnce();
  });
});
