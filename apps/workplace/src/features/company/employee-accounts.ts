import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, AuthService } from "@repo/api-client";
import { limitRefusalOf } from "../account/limit-refusal";
import { statusOf } from "../profile-data/api";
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

/** The accounts of the employees, which only the owner makes, stops and deletes. */
export function useEmployeeAccounts() {
  const { status } = useCompany();
  const owns = status?.company?.role === "OWNER";
  const [accounts, setAccounts] = useState<CompanyAccounts>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setFailed(false);
    try {
      const answer = await AuthService.companyAccountsControllerList();
      if (request === latest.current) setAccounts(answer);
    } catch {
      if (request === latest.current) setFailed(true);
    }
  }, []);
  useEffect(() => {
    if (owns) void reload();
  }, [owns, reload]);

  /** Undefined until it is known, and for managers who are not the owner. */
  const of = useCallback(({ id }: Employee) => (accounts ? accountOf(id, accounts) : undefined), [accounts]);

  return { owns, failed, reload, of };
}
