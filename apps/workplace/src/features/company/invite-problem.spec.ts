import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { inviteProblemOf } from "./invite-problem";

describe("inviteProblemOf", () => {
  const refused = (status: number, body: object = {}) =>
    new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body }, "");
  const availableAt = "2027-01-01T00:00:00.000Z";

  it.each([
    [refused(409, { code: "EMAIL_TAKEN" }), "company.accounts.taken"],
    [refused(409, { code: "HAS_ACCOUNT" }), "company.accounts.hasAccount"],
    [refused(409, { code: "OTHER_EMAIL" }), "company.accounts.otherEmail"],
    [refused(429), "company.accounts.tooSoon"],
    [refused(429, { code: "LIMIT_REACHED", metric: "invitations", availableAt }), "company.accounts.limit"],
    [refused(503, { code: "SERVICE_LIMIT_REACHED", availableAt }), "account.email.mailLimit"],
    [refused(503), "profiles.errorGeneric"],
  ])("explains %o", (error, message) => {
    expect(inviteProblemOf(error).message).toBe(message);
  });
});
