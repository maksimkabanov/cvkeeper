import { describe, expect, it } from "vitest";
import { isInAppBrowser } from "./in-app-browser";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID_CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";

describe("isInAppBrowser", () => {
  it.each([
    ["LinkedIn on iOS", `${IOS} Mobile/15E148 [LinkedInApp]/9.31`],
    ["LinkedIn on Android", `Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) ${ANDROID_CHROME} [LinkedInApp]`],
    ["Instagram", `${IOS} Mobile/15E148 Instagram 380.0.0.0`],
    ["Facebook", `${IOS} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0.0.0]`],
    ["an unknown app on Android", `Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) Version/4.0 ${ANDROID_CHROME}`],
    ["an unknown app on iOS", `${IOS} Mobile/15E148`],
  ])("knows %s", (_name, userAgent) => {
    expect(isInAppBrowser(userAgent)).toBe(true);
  });

  it.each([
    ["Safari on iOS", `${IOS} Version/18.5 Mobile/15E148 Safari/604.1`],
    ["Chrome on iOS", `${IOS} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`],
    ["Chrome on Android", `Mozilla/5.0 (Linux; Android 10; K) ${ANDROID_CHROME}`],
    [
      "Safari on a Mac",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15",
    ],
    ["Firefox", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0"],
  ])("leaves %s alone", (_name, userAgent) => {
    expect(isInAppBrowser(userAgent)).toBe(false);
  });
});
