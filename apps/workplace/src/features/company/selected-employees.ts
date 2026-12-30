import type { Invitee } from "./invitations";
import type { Employee } from "./use-company";

/** The email an invitation starts with: only that of a stopped account can be invited back. */
export const emailToInvite = ({ fixedEmail, accountEmail, email }: Employee) => fixedEmail ?? accountEmail ?? email;

/** What the owner can do with each of the selected employees; one action rarely fits all of them. */
export function sortSelected(selected: Employee[]) {
  const invitees: Invitee[] = [];
  const withoutEmail: string[] = [];
  const invited: Employee[] = [];
  const active: Employee[] = [];
  for (const employee of selected) {
    if (employee.status === "active") {
      active.push(employee);
      continue;
    }
    if (employee.status === "invited") invited.push(employee);
    const email = emailToInvite(employee);
    if (email) invitees.push({ employee, email });
    else withoutEmail.push(employee.fullName);
  }
  return { invitees, withoutEmail, invited, active };
}

/** Does the same with each, one after another; a failed one stops no other. Resolves to the failed ones. */
export async function doWithEach<T>(items: T[], action: (item: T) => Promise<unknown>): Promise<T[]> {
  const failed: T[] = [];
  for (const item of items) {
    try {
      await action(item);
    } catch {
      failed.push(item);
    }
  }
  return failed;
}
