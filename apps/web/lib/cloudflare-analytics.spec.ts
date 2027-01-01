import { describe, expect, it } from "vitest";
import { isCountable } from "./cloudflare-analytics";

const site = "https://cvkeeper.maxkab.com";

describe("isCountable", () => {
  it.each([
    [`${site}/`, ""],
    [`${site}/en/templates?utm_source=linkedin`, "https://www.linkedin.com/"],
    [`${site}/es`, `${site}/en`],
    [`${site}/en/business`, "android-app://com.linkedin.android/"],
    [`${site}/en`, "https://example.com/r/abc"],
  ])("counts %s opened from %j", (opened, referrer) => {
    expect(isCountable(opened, referrer)).toBe(true);
  });

  it.each([
    ["from a shared resume", `${site}/en`, `${site}/r/2Syf4M7oT8FUSCoe`],
    ["from a named resume", `${site}/en`, `${site}/r/jane-doe/backend`],
    ["from an offer", `${site}/en`, `${site}/o/2Syf4M7oT8FUSCoe`],
    ["from the app", `${site}/en`, `${site}/workplace/login?code=1`],
    ["from the app in a language", `${site}/en`, `${site}/es/workplace`],
    ["first opened at a shared resume", `${site}/r/2Syf4M7oT8FUSCoe`, ""],
    ["of a shared link with a language before it", `${site}/en/r/2Syf4M7oT8FUSCoe`, ""],
    ["on staging", "https://cvkeeper-staging.maxkab.com/en", ""],
    ["in development", "http://localhost:8000/en", ""],
  ])("leaves out a page %s", (_, opened, referrer) => {
    expect(isCountable(opened, referrer)).toBe(false);
  });
});
