import type { EmployeeAccount } from "./employee-accounts";
import type { Invitee } from "./invitations";
import type { Employee } from "./use-company";

export type EmployeeWithAccount = { employee: Employee; account: EmployeeAccount | undefined };

/** What can be done with each of the selected employees; one action rarely fits all of them. */
export function sortSelected(selected: EmployeeWithAccount[]) {
  const invitees: Invitee[] = [];
  const withoutEmail: string[] = [];
  const invited: Employee[] = [];
  const active: Employee[] = [];
  for (const { employee, account } of selected) {
    // Not known yet
    if (!account) continue;
    if (account.state === "active") {
      active.push(employee);
      continue;
    }
    if (account.state === "invited") invited.push(employee);
    // The same address as the form for one employee starts with
    const email = account.fixedEmail ?? account.email ?? employee.email;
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
