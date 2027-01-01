import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { jobProblemOf, tailoringProblemOf, type TailoringJob } from "./tailoring-problem";

const availableAt = "2027-01-20T10:00:00.000Z";
const refusal = (status: number, body: unknown) =>
  tailoringProblemOf(
    new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body }, ""),
  );

describe("tailoringProblemOf", () => {
  it.each([
    ["the limit", 403, { code: "LIMIT_REACHED", metric: "aiActions", availableAt }, "limit"],
    ["the attempts", 403, { code: "LIMIT_REACHED", metric: "aiAttempts", availableAt }, "attempts"],
    ["the service", 503, { code: "SERVICE_LIMIT_REACHED", availableAt }, "serviceLimit"],
  ])("tells when to come back: %s", (_name, status, body, key) => {
    expect(refusal(status, body)).toEqual({ key, availableAt: new Date(availableAt) });
  });

  it.each([
    ["another vacancy", 409, { code: "TAILORING_RUNNING" }, "running"],
    ["another vacancy for the history", 409, { code: "PICK_RUNNING" }, "running"],
    ["a profile saved at the same moment", 409, { code: "PROFILE_CHANGED" }, "failed"],
    ["a limit without a time", 403, { code: "LIMIT_REACHED", metric: "aiActions" }, "failed"],
    ["the gateway", 502, "Bad gateway", "failed"],
  ])("names %s", (_name, status, body, key) => {
    expect(refusal(status, body)).toEqual({ key });
  });

  it("knows a request without an answer", () => {
    expect(tailoringProblemOf(new Error("Network Error"))).toEqual({ key: "failed" });
  });
});

it.each([
  ["NOT_A_VACANCY", "NOT_A_VACANCY"],
  ["FAILED", "failed"],
  [undefined, "failed"],
])("explains a job that ended with %s", (problem, key) => {
  expect(jobProblemOf({ id: "1", status: "FAILED", problem } as TailoringJob)).toEqual({ key });
});
