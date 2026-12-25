import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { accountOf, inviteProblemOf } from "./employee-accounts";

const account = (active: boolean) => ({ employeeId: "ada", email: "ada@example.com", active });
const invitation = { employeeId: "ada", email: "new@example.com", expiresAt: "2027-01-01" };
const other = { ...invitation, employeeId: "bob" };

describe("accountOf", () => {
  it.each([
    ["nobody invited", [], [other], { state: "none" }],
    [
      "an open invitation",
      [],
      [invitation],
      { state: "invited", email: "new@example.com", invitedUntil: "2027-01-01" },
    ],
    ["an account", [account(true)], [], { state: "active", email: "ada@example.com" }],
    ["a stopped account", [account(false)], [], { state: "stopped", fixedEmail: "ada@example.com" }],
    [
      "a stopped account invited back",
      [account(false)],
      [invitation],
      { state: "invited", fixedEmail: "ada@example.com" },
    ],
  ])("tells %s", (_, accounts, invitations, expected) => {
    expect(accountOf("ada", { accounts, invitations })).toMatchObject(expected);
  });
});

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
