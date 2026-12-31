import type { Employee } from "./use-company";

/** An employee for the tests; the name is the id too. */
export const testEmployee = (fullName: string, rest: Partial<Employee> = {}): Employee => ({
  id: fullName,
  fullName,
  email: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  profiles: 0,
  tailored: 0,
  hasAccount: false,
  manages: false,
  status: "none",
  accountEmail: null,
  fixedEmail: null,
  invitedUntil: null,
  ...rest,
});
