import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import es from "../../locales/es.json";
import ru from "../../locales/ru.json";
import { CaptchaError, createTokenSource } from "./token-source";

describe("createTokenSource", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("gives a token that is already there", async () => {
    const source = createTokenSource();
    source.ready("token");
    await expect(source.get()).resolves.toBe("token");
  });

  it("waits for a token", async () => {
    const source = createTokenSource();
    const token = source.get();
    source.ready("late");
    await expect(token).resolves.toBe("late");
  });

  it("needs no token when the captcha is off", async () => {
    const source = createTokenSource();
    source.ready(undefined);
    await expect(source.get()).resolves.toBeUndefined();
  });

  it("rejects when the captcha fails", async () => {
    const source = createTokenSource();
    const token = source.get();
    source.fail();
    await expect(token).rejects.toThrow(CaptchaError);
  });

  it("rejects when no token comes in time", async () => {
    const token = createTokenSource(1000).get();
    vi.advanceTimersByTime(1000);
    await expect(token).rejects.toThrow(CaptchaError);
  });

  it("forgets a used token and a failure", async () => {
    const source = createTokenSource();
    source.ready("used");
    source.reset();
    const second = source.get();
    source.ready("new");
    await expect(second).resolves.toBe("new");

    source.fail();
    source.reset();
    const third = source.get();
    source.ready("after failure");
    await expect(third).resolves.toBe("after failure");
  });
});

describe("translations", () => {
  it.each([
    ["en", en],
    ["ru", ru],
    ["es", es],
  ])("%s explains a failed check", (_locale, dictionary) => {
    expect(dictionary.authCard.errorCaptcha).toBeTruthy();
  });
});
