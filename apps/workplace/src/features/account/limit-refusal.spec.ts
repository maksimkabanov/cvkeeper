import { describe, expect, it } from "vitest";
import { ApiError } from "@repo/api-client";
import { limitRefusalOf } from "./limit-refusal";

const failure = (status: number, body: unknown) =>
  new ApiError(
    { method: "POST", url: "/api/auth/register" },
    { url: "", ok: false, status, statusText: "", body },
    "failed",
  );

const availableAt = "2026-12-21T09:30:00.000Z";

describe("limitRefusalOf", () => {
  it("reads the daily limit of the service's mail", () => {
    expect(
      limitRefusalOf(
        failure(503, { code: "SERVICE_LIMIT_REACHED", availableAt }),
      ),
    ).toEqual({ kind: "mail", availableAt: new Date(availableAt) });
  });

  it.each(["emailCodes", "emailChanges"])(
    "reads the %s limit of the account",
    (metric) => {
      expect(
        limitRefusalOf(
          failure(429, { code: "LIMIT_REACHED", metric, limit: 1, availableAt }),
        ),
      ).toEqual({ kind: metric, availableAt: new Date(availableAt) });
    },
  );

  it("takes no other failure for a limit", () => {
    // The resend cooldown: a 429 without a body code
    expect(limitRefusalOf(failure(429, { message: "Too Many" }))).toBeUndefined();
    expect(
      limitRefusalOf(failure(429, { code: "LIMIT_REACHED", metric: "x", availableAt })),
    ).toBeUndefined();
    expect(
      limitRefusalOf(failure(503, { code: "SERVICE_LIMIT_REACHED" })),
    ).toBeUndefined();
    expect(limitRefusalOf(new Error("offline"))).toBeUndefined();
  });
});
