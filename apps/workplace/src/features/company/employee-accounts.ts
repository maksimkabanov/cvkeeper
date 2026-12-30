import { useCallback } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, AuthService } from "@repo/api-client";
import { limitRefusalOf } from "../account/limit-refusal";
import { statusOf } from "../profile-data/api";
import { fetchAnew } from "../queries/query-changes";
import { useCompany, type Employee } from "./use-company";

type CompanyAccounts = Awaited<ReturnType<typeof AuthService.companyAccountsControllerList>>;

/** What the owner sees of the account of an employee: `auth` has it, not `api`. */
export type EmployeeAccount = {
  state: "none" | "invited" | "active" | "stopped";
  /** The email of the account, or the invited one. */
  email?: string;
  /** Only this one can be invited: the employee has a stopped account of it. */
  fixedEmail?: string;
  /** Until when an invitation can be accepted. */
  invitedUntil?: string;
};

export function accountOf(employeeId: string, { accounts, invitations }: CompanyAccounts): EmployeeAccount {
  const account = accounts.find((item) => item.employeeId === employeeId);
  if (account?.active) return { state: "active", email: account.email };
  const fixedEmail = account?.email;
  const invitation = invitations.find((item) => item.employeeId === employeeId);
  if (invitation) {
    return { state: "invited", email: invitation.email, fixedEmail, invitedUntil: invitation.expiresAt };
  }
  return account ? { state: "stopped", email: account.email, fixedEmail } : { state: "none" };
}

export type InviteProblem = { message: string; availableAt?: Date };

const REFUSALS: Record<string, string> = {
  EMAIL_TAKEN: "company.accounts.taken",
  HAS_ACCOUNT: "company.accounts.hasAccount",
  OTHER_EMAIL: "company.accounts.otherEmail",
};

/** Why an invitation was not sent: a key of a text, and for a limit when it allows the next one. */
export function inviteProblemOf(error: unknown): InviteProblem {
  const limit = limitRefusalOf(error);
  if (limit) {
    const message = limit.kind === "mail" ? "account.email.mailLimit" : "company.accounts.limit";
    return { message, availableAt: limit.availableAt };
  }
  switch (statusOf(error)) {
    case 400:
      return { message: "account.email.invalid" };
    case 404:
      return { message: "company.employees.gone" };
    case 409: {
      const { code } = ((error as ApiError).body ?? {}) as { code?: string };
      return { message: REFUSALS[code ?? ""] ?? "profiles.errorGeneric" };
    }
    case 429:
      return { message: "company.accounts.tooSoon" };
    default:
      return { message: "profiles.errorGeneric" };
  }
}

const accountsQuery = queryOptions({
  queryKey: ["company", "accounts"],
  queryFn: (): Promise<CompanyAccounts> => AuthService.companyAccountsControllerList(),
});

/** The accounts of the employees, which only the owner makes, stops and deletes. */
export function useEmployeeAccounts() {
  const { status } = useCompany();
  const owns = status?.company?.role === "OWNER";
  const client = useQueryClient();
  const { data: accounts, isError: failed } = useQuery({ ...accountsQuery, enabled: owns });
  const reload = useCallback(async () => {
    // The list says that it failed
    await fetchAnew(client, accountsQuery).catch(() => undefined);
  }, [client]);

  /** Undefined until it is known, and for managers who are not the owner. */
  const of = useCallback(({ id }: Employee) => (accounts ? accountOf(id, accounts) : undefined), [accounts]);

  /** The employees who have or are offered an account with one of the emails; nobody for managers who are not the owner. */
  const idsOf = useCallback(
    (emails: string[]) => {
      const wanted = new Set(emails.map((email) => email.trim().toLowerCase()));
      const all = accounts ? [...accounts.accounts, ...accounts.invitations] : [];
      return all.filter(({ email }) => wanted.has(email.toLowerCase())).map(({ employeeId }) => employeeId);
    },
    [accounts],
  );

  return { owns, failed, reload, of, idsOf, loading: owns && !accounts && !failed };
}
