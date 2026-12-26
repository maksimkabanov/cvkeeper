import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { PrintFailedError } from "./print-failed";
import { printProblemOf } from "./print-problem";

function refusal(status: number, headers: Record<string, string> = {}, data?: unknown) {
  const response: AxiosResponse = {
    status,
    statusText: "",
    headers,
    data,
    config: { headers: new AxiosHeaders() },
  };
  return new AxiosError("refused", undefined, undefined, undefined, response);
}

describe("printProblemOf", () => {
  it.each([
    ["15", 1],
    ["60", 1],
    ["61", 2],
    ["2400", 40],
  ])("says when a user over the limit may try again: %s s", (seconds, minutes) => {
    expect(printProblemOf(refusal(429, { "retry-after": seconds }))).toEqual({
      key: "resumeEditor.pdfLimit",
      values: { minutes },
    });
  });

  it("falls back to a minute without a usable Retry-After", () => {
    expect(printProblemOf(refusal(429)).values).toEqual({ minutes: 1 });
  });

  it("says when the next PDF comes once the limit of the account is reached", () => {
    const availableAt = "2027-01-20T10:00:00.000Z";
    const body = { code: "LIMIT_REACHED", metric: "prints", limit: 20, availableAt };

    expect(printProblemOf(refusal(403, {}, body))).toEqual({
      key: "resumeEditor.pdfUsedUp",
      values: { limit: 20 },
      availableAt: new Date(availableAt),
    });
    expect(printProblemOf(refusal(403)).key).toBe("resumeEditor.pdfFailed");
  });

  it("tells the limit of names from the one of PDFs", () => {
    const body = { code: "LIMIT_REACHED", metric: "names", limit: 3 };

    expect(printProblemOf(refusal(403, {}, body))).toEqual({
      key: "nameLimit.print",
      values: { limit: 3 },
      nameLimit: 3,
    });
  });

  it("tells a resume that cannot be printed from a print that failed", () => {
    expect(printProblemOf(new PrintFailedError("REFUSED")).key).toBe("resumeEditor.pdfRefused");
    expect(printProblemOf(new PrintFailedError()).key).toBe("resumeEditor.pdfFailed");
  });

  it("tells a full queue from other failures", () => {
    expect(printProblemOf(refusal(503)).key).toBe("resumeEditor.pdfBusy");
    expect(printProblemOf(refusal(500)).key).toBe("resumeEditor.pdfFailed");
    expect(printProblemOf(new Error("offline")).key).toBe("resumeEditor.pdfFailed");
  });
});
