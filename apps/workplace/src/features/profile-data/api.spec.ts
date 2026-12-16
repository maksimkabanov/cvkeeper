import { describe, expect, it } from "vitest";
import { ApiError } from "@repo/api-client";
import { profileLimitOf } from "./api";

const failure = (status: number, body: unknown) =>
  new ApiError(
    { method: "POST", url: "/api/orgs/o/profile-data" },
    { url: "", ok: false, status, statusText: "", body },
    "failed",
  );

describe("profileLimitOf", () => {
  const body = { code: "LIMIT_REACHED", metric: "profiles", limit: 10 };

  it("reads the limit the api names", () => {
    expect(profileLimitOf(failure(403, body))).toBe(10);
  });

  it("takes no other failure for it", () => {
    expect(profileLimitOf(failure(500, body))).toBeUndefined();
    expect(profileLimitOf(failure(403, undefined))).toBeUndefined();
    expect(profileLimitOf(failure(403, { message: "Forbidden" }))).toBeUndefined();
    expect(profileLimitOf(failure(403, { ...body, metric: "prints" }))).toBeUndefined();
    expect(profileLimitOf(new Error("offline"))).toBeUndefined();
  });
});
