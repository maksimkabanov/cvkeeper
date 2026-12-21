import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { PrintFailedError } from "./print-failed";
import { printFailureOf } from "./print-failure";

const answer = (status: number, data?: unknown) =>
  new AxiosError("refused", undefined, undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    data,
    config: { headers: new AxiosHeaders() },
  });

describe("printFailureOf", () => {
  it("reports a print without an answer", () => {
    expect(printFailureOf(new AxiosError("Network Error"))).toEqual(
      new Error("api did not answer"),
    );
  });

  // The page of the gateway is not JSON, so it is read as `undefined`
  it.each([413, 502, 504])("reports a %d of the gateway", (status) => {
    expect(printFailureOf(answer(status))).toEqual(new Error(`api answered ${status}`));
  });

  it.each([401, 403, 429, 500, 503])("leaves a %d of a service to the service", (status) => {
    expect(printFailureOf(answer(status, { statusCode: status }))).toBeUndefined();
  });

  it("leaves a print that failed in the queue to the services", () => {
    expect(printFailureOf(new PrintFailedError())).toBeUndefined();
  });

  it("passes on a mistake of the page itself", () => {
    const error = new TypeError("x is not a function");
    expect(printFailureOf(error)).toBe(error);
  });
});
