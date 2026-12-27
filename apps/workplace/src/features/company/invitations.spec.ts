import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { inviteAll, newInvitees, statusOfEmployee, type Invitee } from "./invitations";
import type { Employee } from "./use-company";

const employee = (id: string, email: string | null = `${id}@example.com`, hasAccount = false): Employee => ({
  id,
  fullName: id,
  email,
  createdAt: "2026-01-01T00:00:00.000Z",
  profiles: 0,
  hasAccount,
  manages: false,
});

const refusal = (status: number, body: object) =>
  new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body }, "");
const taken = refusal(409, { code: "EMAIL_TAKEN" });
const availableAt = "2027-01-02T00:00:00.000Z";
const limit = refusal(429, { code: "LIMIT_REACHED", metric: "invitations", availableAt });
const mailLimit = refusal(503, { code: "SERVICE_LIMIT_REACHED", availableAt });

describe("inviteAll", () => {
  /** Invites a person for each answer; undefined is a sent invitation. */
  const run = async (answers: (Error | undefined)[]) => {
    const asked: string[] = [];
    const people: Invitee[] = answers.map((_, index) => ({
      employee: { id: String(index), fullName: `${index}` },
      email: `${index}@example.com`,
    }));
    const report = await inviteAll(
      people,
      async ({ employee: { id } }) => {
        asked.push(id);
        const answer = answers[Number(id)];
        if (answer) throw answer;
      },
      () => undefined,
    );
    return {
      asked: asked.length,
      sent: report.sent,
      failed: report.failed.map(({ employee: { id } }) => id),
      left: report.left?.count,
    };
  };

  it.each([
    ["everybody", [undefined, undefined], { asked: 2, sent: 2, failed: [], left: undefined }],
    ["the others after a refusal", [taken, undefined], { asked: 2, sent: 1, failed: ["0"], left: undefined }],
    ["the others after the limit of one address", [limit, undefined], { asked: 2, sent: 1, failed: ["0"], left: undefined }],
    [
      "nobody after the limit of the company",
      [undefined, taken, limit, limit, undefined],
      { asked: 4, sent: 1, failed: ["1"], left: 3 },
    ],
    ["nobody after the limit of the service", [undefined, mailLimit, undefined], { asked: 2, sent: 1, failed: [], left: 2 }],
  ])("invites %s", async (_, answers, expected) => {
    expect(await run(answers)).toEqual(expected);
  });
});

describe("newInvitees", () => {
  it("takes only people who were just added with an email", () => {
    const old = employee("old");
    const now = [old, employee("Ada"), employee("bob", null), employee("colleague")];
    const invitees = newInvitees([old], now, ["old@example.com", "ada@example.com"]);
    expect(invitees.map(({ employee: { id } }) => id)).toEqual(["Ada"]);
  });
});

describe("statusOfEmployee", () => {
  it.each([
    ["the owner before the accounts are known", true, undefined, false, undefined],
    ["the owner of nobody invited", true, { state: "none" }, false, "none"],
    ["the owner of an invited one", true, { state: "invited" }, false, "invited"],
    ["a manager of an account", false, undefined, true, "active"],
    ["a manager of the others", false, undefined, false, "noAccount"],
  ] as const)("tells %s", (_, owns, account, hasAccount, status) => {
    expect(statusOfEmployee(employee("ada", null, hasAccount), { owns, account })).toBe(status);
  });
});
