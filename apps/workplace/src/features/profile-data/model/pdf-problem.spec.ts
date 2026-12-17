import { describe, expect, it } from "vitest";
import { ApiError } from "@repo/api-client";
import { pdfProblemOf } from "./pdf-problem";

const failure = (status: number, body?: unknown) =>
  new ApiError(
    { method: "POST", url: "/api/resume-import" },
    { url: "", ok: false, status, statusText: "", body },
    "failed",
  );

describe("pdfProblemOf", () => {
  it("names what is wrong with the file", () => {
    expect(pdfProblemOf(failure(422, { code: "NOT_A_RESUME" }))).toEqual({ key: "NOT_A_RESUME" });
    expect(pdfProblemOf(failure(413, "<html>"))).toEqual({ key: "tooLarge" });
  });

  it("tells the limits apart and says when the next file may be read", () => {
    const availableAt = "2026-12-24T10:00:00.000Z";
    const refusal = (metric: string) =>
      pdfProblemOf(failure(403, { code: "LIMIT_REACHED", metric, limit: 1, availableAt }));

    expect(refusal("parses")).toEqual({
      key: "limit",
      limit: 1,
      availableAt: new Date(availableAt),
    });
    expect(refusal("parseAttempts").key).toBe("attempts");
    expect(refusal("profiles").key).toBe("profiles");
  });

  it("takes everything else for a failure of ours", () => {
    for (const error of [
      failure(503, { message: "busy" }),
      failure(422, { code: "NEW_CODE" }),
      failure(403, { code: "LIMIT_REACHED", metric: "prints" }),
      failure(403),
      new Error("offline"),
    ]) {
      expect(pdfProblemOf(error)).toEqual({ key: "failed" });
    }
  });
});
