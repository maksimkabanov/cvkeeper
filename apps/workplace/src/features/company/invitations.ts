import { inviteProblemOf, type EmployeeAccount, type InviteProblem } from "./employee-accounts";
import type { Employee } from "./use-company";

/** The account of an employee; `noAccount` is all a manager who is not the owner can tell of the others. */
export type EmployeeStatus = EmployeeAccount["state"] | "noAccount";

/** Undefined while the owner waits for the accounts: `api` alone knows nothing of invitations. */
export function statusOfEmployee(
  { hasAccount }: Employee,
  { owns, account }: { owns: boolean; account: EmployeeAccount | undefined },
): EmployeeStatus | undefined {
  if (owns) return account?.state;
  return hasAccount ? "active" : "noAccount";
}

export type Invitee = { employee: Pick<Employee, "id" | "fullName">; email: string };

/** Those of the employees who are not in `before` and have an email. */
export const newInvitees = (before: Employee[], now: Employee[], emails: string[]): Invitee[] => {
  const old = new Set(before.map(({ id }) => id));
  const wanted = new Set(emails.map((email) => email.toLowerCase()));
  return now.flatMap((employee) => {
    const { id, email } = employee;
    return email && !old.has(id) && wanted.has(email.toLowerCase()) ? [{ employee, email }] : [];
  });
};

export type InviteReport = {
  sent: number;
  failed: (Invitee & { problem: InviteProblem })[];
  /** Who was not invited because of a limit of the day, and which. */
  left: { count: number; problem: InviteProblem } | undefined;
};

/**
 * Invites people one after another; a refused one stops no other. A limit of the day does: of the whole service at once,
 * of invitations when it refuses two in a row, as the first may be the limit of one address.
 */
export async function inviteAll(
  people: Invitee[],
  send: (invitee: Invitee) => Promise<unknown>,
  onProgress: (done: number) => void,
): Promise<InviteReport> {
  const failed: InviteReport["failed"] = [];
  let sent = 0;
  let limited = false;
  for (const [index, invitee] of people.entries()) {
    try {
      await send(invitee);
      sent += 1;
      limited = false;
    } catch (error) {
      const problem = inviteProblemOf(error);
      const isLimit = problem.availableAt !== undefined;
      if (isLimit && (limited || problem.message === "account.email.mailLimit")) {
        if (limited) failed.pop();
        return { sent, failed, left: { count: people.length - sent - failed.length, problem } };
      }
      failed.push({ ...invitee, problem });
      limited = isLimit;
    }
    onProgress(index + 1);
  }
  return { sent, failed, left: undefined };
}
