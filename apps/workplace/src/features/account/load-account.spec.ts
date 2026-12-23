import { AuthService } from "@repo/api-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAccount, RETRY_DELAY_MS } from "./load-account";

const account = { admin: false } as Awaited<ReturnType<typeof AuthService.authControllerMe>>;
const failure = (status?: number) => Object.assign(new Error("failed"), { status });

describe("loadAccount", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("tells a visitor without a session at once", async () => {
    vi.spyOn(AuthService, "authControllerMe").mockRejectedValue(failure(401));
    const onLost = vi.fn();
    expect(await loadAccount(new AbortController().signal, onLost)).toBeUndefined();
    expect(onLost).not.toHaveBeenCalled();
  });

  it.each([
    ["no connection", undefined],
    ["a service that is away", 503],
    ["too many requests", 429],
  ])("asks again after %s instead of ending the session", async (_name, status) => {
    vi.spyOn(AuthService, "authControllerMe")
      .mockRejectedValueOnce(failure(status))
      .mockRejectedValueOnce(failure(status))
      .mockResolvedValue(account);
    const onLost = vi.fn();
    const loading = loadAccount(new AbortController().signal, onLost);
    await vi.advanceTimersByTimeAsync(2 * RETRY_DELAY_MS);
    expect(await loading).toBe(account);
    expect(onLost.mock.calls).toEqual([[1], [2]]);
  });

  it("stops asking once the page is gone", async () => {
    const me = vi.spyOn(AuthService, "authControllerMe").mockRejectedValue(failure(503));
    const page = new AbortController();
    const loading = loadAccount(page.signal, () => page.abort());
    const stopped = expect(loading).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(5 * RETRY_DELAY_MS);
    await stopped;
    expect(me).toHaveBeenCalledOnce();
  });
});
