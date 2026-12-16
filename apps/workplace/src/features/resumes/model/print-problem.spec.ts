import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { printProblemOf } from "./print-problem";

function refusal(status: number, headers: Record<string, string> = {}) {
  const response: AxiosResponse = {
    status,
    statusText: "",
    headers,
    data: undefined,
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

  it("tells a busy renderer from other failures", () => {
    expect(printProblemOf(refusal(503)).key).toBe("resumeEditor.pdfBusy");
    expect(printProblemOf(refusal(500)).key).toBe("resumeEditor.pdfFailed");
    expect(printProblemOf(new Error("offline")).key).toBe("resumeEditor.pdfFailed");
  });
});
