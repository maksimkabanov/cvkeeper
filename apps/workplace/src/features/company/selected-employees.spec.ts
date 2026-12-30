import { describe, expect, it } from "vitest";
import { doWithEach, sortSelected } from "./selected-employees";
import type { Employee } from "./use-company";

const ada = (email: string | null, status: Employee["status"], accountEmail: string | null = null, fixedEmail: string | null = null) =>
  ({ id: "ada", fullName: "Ada", email, status, accountEmail, fixedEmail }) as Employee;
const sorted = (employee: Employee) => {
  const { invitees, withoutEmail, invited, active } = sortSelected([employee]);
  return {
    invites: invitees.map(({ email }) => email),
    withoutEmail,
    cancels: invited.length,
    stops: active.length,
  };
};
const NOTHING = { invites: [], withoutEmail: [], cancels: 0, stops: 0 };

describe("sortSelected", () => {
  it.each<[string, Employee, object]>([
    ["invites who has an email", ada("ada@a.com", "none"), { invites: ["ada@a.com"] }],
    ["names who has none", ada(null, "none"), { withoutEmail: ["Ada"] }],
    [
      "invites again to the address of the invitation, or cancels it",
      ada("new@a.com", "invited", "old@a.com"),
      { invites: ["old@a.com"], cancels: 1 },
    ],
    [
      "invites who was stopped only to the email of the account",
      ada("new@a.com", "stopped", "old@a.com", "old@a.com"),
      { invites: ["old@a.com"] },
    ],
    ["only stops an account in use", ada("ada@a.com", "active", "ada@a.com"), { stops: 1 }],
  ])("%s", (_, employee, expected) => {
    expect(sorted(employee)).toEqual({ ...NOTHING, ...expected });
  });
});

describe("doWithEach", () => {
  it("goes on after a failure and tells which failed", async () => {
    const done: number[] = [];
    const failed = await doWithEach([1, 2, 3], async (item) => {
      if (item === 2) throw new Error("refused");
      done.push(item);
    });
    expect(done).toEqual([1, 3]);
    expect(failed).toEqual([2]);
  });
});
