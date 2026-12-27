import { EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import { EMAIL } from "../import/people";

/** Whom a resume names, as the document has it: either may be missing or no name or address at all. */
export type InResume = { name?: string | null; email?: string | null };

export type NewEmployee = { fullName: string; email: string };

/** What the fields of a new employee start with. A resume often has a private email, so the manager sees it first. */
export function newEmployeeOf({ name, email }: InResume): NewEmployee {
  const address = email?.trim() ?? "";
  return {
    fullName: (name ?? "").replace(/\s+/g, " ").trim().slice(0, EMPLOYEE_NAME_MAX_LENGTH).trim(),
    email: EMAIL.test(address) && address.length <= EMPLOYEE_EMAIL_MAX_LENGTH ? address : "",
  };
}
