import axios, { AxiosError } from "axios";
import { ResumeLinksService } from "@repo/api-client";
import { installRefreshOnUnauthorized, REFRESH_URL } from "@repo/api-client/refresh-on-unauthorized";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ANSWER_TIMEOUT_MS, sharedProfiles } from "./shared-profiles";

const ask = vi.spyOn(ResumeLinksService, "resumeLinksControllerOfProfiles");

beforeEach(() => {
  vi.useFakeTimers();
  ask.mockReset();
});
afterEach(() => vi.useRealTimers());

it("asks only about the given profiles", async () => {
  const profiles = [{ profileDataId: "a", opens: true, showsLook: false }];
  ask.mockResolvedValue({ profiles });
  await expect(sharedProfiles(["a", "b"])).resolves.toEqual(profiles);
  expect(ask).toHaveBeenCalledWith({ profileIds: ["a", "b"] });
});

it("asks nothing about no profiles, which the api refuses", async () => {
  await expect(sharedProfiles([])).resolves.toEqual([]);
  expect(ask).not.toHaveBeenCalled();
});

it.each([
  ["fails", () => Promise.reject(new Error("offline"))],
  ["does not come in time", () => new Promise<never>(() => {})],
])("does not say that nothing is shared when the answer %s", async (_what, answer) => {
  ask.mockImplementation(answer);
  const shared = sharedProfiles(["a"]);
  await vi.advanceTimersByTimeAsync(ANSWER_TIMEOUT_MS);
  await expect(shared).resolves.toBeUndefined();
});

it.each([
  ["the session has ended", 401, "signedOut"],
  ["the sign-in service is away", 503, undefined],
])("tells apart that %s", async (_what, status, result) => {
  const { adapter } = axios.defaults;
  const remove = installRefreshOnUnauthorized();
  axios.defaults.adapter = async (config) => {
    const response = { status: config.url?.endsWith(REFRESH_URL) ? status : 401, data: {}, statusText: "", headers: {}, config };
    throw new AxiosError("refused", undefined, config, undefined, response);
  };
  ask.mockRestore();
  try {
    await expect(sharedProfiles(["a"])).resolves.toBe(result);
  } finally {
    remove();
    axios.defaults.adapter = adapter;
    vi.spyOn(ResumeLinksService, "resumeLinksControllerOfProfiles");
  }
});
