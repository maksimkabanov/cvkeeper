import { describe, expect, it } from "vitest";
import { ApiError } from "@repo/api-client";
import { isActive } from "../../waiting/use-wait-notice";
import { jobProblemOf, limitProblemOf, pdfProblemOf, type PdfJob } from "./pdf-problem";

const failure = (status: number, body?: unknown) =>
  new ApiError(
    { method: "POST", url: "/api/resume-import" },
    { url: "", ok: false, status, statusText: "", body },
    "failed",
  );

const job = (values: Partial<PdfJob>) =>
  ({ id: "job-1", fileName: "cv.pdf", status: "FAILED", ...values }) as PdfJob;

describe("a queued file", () => {
  it("is asked about until it is over", () => {
    expect(isActive(job({ status: "QUEUED" as PdfJob["status"] }))).toBe(true);
    expect(isActive(job({ status: "RUNNING" as PdfJob["status"] }))).toBe(true);
    expect(isActive(job({ status: "DONE" as PdfJob["status"] }))).toBe(false);
    expect(isActive(undefined)).toBe(false);
  });

  it("says why it was not read", () => {
    const problemOf = (problem: string) =>
      jobProblemOf(job({ problem: problem as PdfJob["problem"] })).key;
    expect(problemOf("TOO_LONG")).toBe("TOO_LONG");
    expect(problemOf("FAILED")).toBe("failed");
    expect(problemOf("NEW_CODE")).toBe("failed");
  });
});

describe("limitProblemOf", () => {
  it("names a limit told in advance, with a date only where waiting helps", () => {
    const availableAt = "2026-12-24T10:00:00.000Z";
    expect(limitProblemOf({ metric: "parseAttempts", limit: 3, availableAt })).toEqual({
      key: "attempts",
      limit: 3,
      availableAt: new Date(availableAt),
    });
    expect(limitProblemOf({ metric: "profiles", limit: 10 })).toEqual({
      key: "profiles",
      limit: 10,
    });
    expect(limitProblemOf({ metric: "newMetric" })).toEqual({ key: "failed" });
  });
});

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

  it("tells a full queue", () => {
    expect(pdfProblemOf(failure(503))).toEqual({ key: "busy" });
  });

  it("tells when files are read again after the service's limit of the day", () => {
    const availableAt = "2026-12-18T09:00:00.000Z";
    expect(
      pdfProblemOf(failure(503, { code: "SERVICE_LIMIT_REACHED", availableAt })),
    ).toEqual({ key: "serviceLimit", availableAt: new Date(availableAt) });
  });

  it("takes everything else for a failure of ours", () => {
    for (const error of [
      failure(500),
      failure(422, { code: "NEW_CODE" }),
      failure(403, { code: "LIMIT_REACHED", metric: "prints" }),
      failure(403),
      new Error("offline"),
    ]) {
      expect(pdfProblemOf(error)).toEqual({ key: "failed" });
    }
  });
});
