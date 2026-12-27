import { describe, expect, it } from "vitest";
import type { EmployeeAccount } from "./employee-accounts";
import { doWithEach, sortSelected } from "./selected-employees";
import type { Employee } from "./use-company";

const person = (fullName: string, email?: string) => ({ id: fullName, fullName, email }) as Employee;
const sorted = (employee: Employee, account: EmployeeAccount | undefined) => {
  const { invitees, withoutEmail, invited, active } = sortSelected([{ employee, account }]);
  return {
    invites: invitees.map(({ email }) => email),
    withoutEmail,
    cancels: invited.length,
    stops: active.length,
  };
};
const NOTHING = { invites: [], withoutEmail: [], cancels: 0, stops: 0 };

describe("sortSelected", () => {
  it.each<[string, Employee, EmployeeAccount | undefined, Partial<typeof NOTHING> | object]>([
    ["invites who has an email", person("Ada", "ada@a.com"), { state: "none" }, { invites: ["ada@a.com"] }],
    ["names who has none", person("Ada"), { state: "none" }, { withoutEmail: ["Ada"] }],
    [
      "invites again to the address of the invitation, or cancels it",
      person("Ada", "new@a.com"),
      { state: "invited", email: "old@a.com" },
      { invites: ["old@a.com"], cancels: 1 },
    ],
    [
      "invites who was stopped only to the email of the account",
      person("Ada", "new@a.com"),
      { state: "stopped", email: "old@a.com", fixedEmail: "old@a.com" },
      { invites: ["old@a.com"] },
    ],
    ["only stops an account in use", person("Ada", "ada@a.com"), { state: "active", email: "ada@a.com" }, { stops: 1 }],
    ["does nothing while the account is not known", person("Ada", "ada@a.com"), undefined, {}],
  ])("%s", (_, employee, account, expected) => {
    expect(sorted(employee, account)).toEqual({ ...NOTHING, ...expected });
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
