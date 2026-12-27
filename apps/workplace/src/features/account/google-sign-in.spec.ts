import { AuthService } from "@repo/api-client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { destinationOf, sharedResumeOf } from "./auth-pages";
import { forgetPlace, googleReturnOf, keepPlace, offersGoogle } from "./google-sign-in";

const kept = new Map<string, string>();
const storage = () => ({
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => void kept.set(key, value),
  removeItem: (key: string) => void kept.delete(key),
});
const refused = () => {
  throw new Error("SecurityError");
};
/** The sign-in form as it opens after the way through Google. */
const formAfter = (search: string, from = storage) => ({
  pathname: "/login",
  search: "",
  hash: "",
  state: googleReturnOf(search, from)?.state,
});

describe("the way back from Google", () => {
  beforeEach(() => kept.clear());

  it("goes on to the page that asked for the sign-in", () => {
    keepPlace({ from: "/invitation/abc" }, storage);
    expect(googleReturnOf("?google=done", storage)?.signedIn).toBe(true);
    expect(destinationOf(formAfter("?google=done"))).toBe("/invitation/abc");
  });

  it("goes on to the shared resume", () => {
    keepPlace({ from: "/profiles", resume: "/r/code" }, storage);
    expect(sharedResumeOf(formAfter("?google=done"))).toBe("/r/code");
  });

  it.each([
    ["es", "es"],
    ["xx", undefined],
  ])("brings back a language picked on the form: %s", (picked, language) => {
    keepPlace({ language: picked as "es" }, storage);
    expect(googleReturnOf("?google=done", storage)?.language).toBe(language);
  });

  it.each([
    ["nothing was kept", storage],
    ["the browser refuses the storage", refused],
  ])("goes on to the profiles when %s", (_case, from) => {
    keepPlace({ from: "/profiles/1" }, refused);
    forgetPlace(refused);
    expect(destinationOf(formAfter("?google=done", from))).toBe("/profiles");
  });

  it.each([
    ["email", "authCard.google.errorEmail"],
    ["company", "authCard.google.errorCompany"],
    ["unknown", undefined],
    ["cancelled", undefined],
  ])("tells why there is no session: %s", (outcome, message) => {
    const back = googleReturnOf(`?google=${outcome}`, storage);
    expect(back).toMatchObject({ signedIn: false });
    expect(back?.state.googleProblem).toBe(message);
  });

  it("is not every opening of the form", () => {
    expect(googleReturnOf("?import=pdf", storage)).toBeUndefined();
  });
});

describe("offersGoogle", () => {
  const BROWSER = "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
  const ask = vi.spyOn(AuthService, "authControllerSignInOptions");
  type Answer = ReturnType<typeof AuthService.authControllerSignInOptions>;

  it("shows no button inside another app, without an answer, or without a key", async () => {
    expect(await offersGoogle("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 [LinkedInApp]")).toBe(false);
    expect(ask).not.toHaveBeenCalled();
    ask.mockReturnValueOnce(Promise.reject(new Error("offline")) as Answer);
    expect(await offersGoogle(BROWSER)).toBe(false);
    ask.mockReturnValueOnce(Promise.resolve({ google: true }) as Answer);
    expect(await offersGoogle(BROWSER)).toBe(true);
  });
});
