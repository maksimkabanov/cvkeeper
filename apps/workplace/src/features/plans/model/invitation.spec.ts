import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { durationText, invitationCodeOf, invitationProblemOf } from "./invitation";

describe("invitationCodeOf", () => {
  it.each([
    ["/invitation/aB3_-x", "aB3_-x"],
    ["/invitation/aB3/", "aB3"],
    ["/invitation", undefined],
    ["/invitation/a/b", undefined],
    ["/profiles/invitation", undefined],
  ])("finds in %s the code %s", (address, code) => {
    expect(invitationCodeOf(address)).toBe(code);
  });
});

describe("durationText", () => {
  it.each([
    ["en", 1, "MONTH", "1 month"],
    ["en", 14, "DAY", "14 days"],
    ["ru", 3, "MONTH", "3 месяца"],
    ["ru", 5, "DAY", "5 дней"],
    ["pt", 2, "MONTH", "2 meses"],
  ] as const)("in %s: %i %s", (locale, count, unit, text) => {
    expect(durationText({ count, unit }, locale)).toBe(text);
  });
});

describe("invitationProblemOf", () => {
  const failure = (status: number, body: unknown = {}) =>
    new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body }, "");

  it.each([
    ["unknown", failure(404)],
    ["closed", failure(410)],
    ["used", failure(409, { code: "INVITATION_USED" })],
    ["nothing", failure(409, { code: "NOTHING_TO_ADD" })],
    ["companiesOnly", failure(409, { code: "COMPANIES_ONLY" })],
    ["ownerOnly", failure(409, { code: "OWNER_ONLY" })],
    ["individualsOnly", failure(409, { code: "INDIVIDUALS_ONLY" })],
    [undefined, failure(503)],
    [undefined, new Error("offline")],
  ])("names %s", (problem, error) => {
    expect(invitationProblemOf(error)).toBe(problem);
  });
});
