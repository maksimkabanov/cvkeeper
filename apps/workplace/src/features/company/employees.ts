import type { Employee } from "./use-company";

/** As the api allows. */
export const EMPLOYEE_NAME_MAX_LENGTH = 200;
export const EMPLOYEE_EMAIL_MAX_LENGTH = 254;

/** The key of mutations that a window with a form about employees waits for: it does not close while one runs. */
export const EMPLOYEE_CHANGE = ["company", "employee-change"];

/** Without case and accents, so that "Jose" finds "José". */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The only employee with this name, as an imported resume gives it. */
export function namesakeOf(employees: Employee[], name: string | undefined): Employee | undefined {
  const same = (text: string) => plain(text).replace(/\s+/g, " ").trim();
  const found = name?.trim() ? employees.filter(({ fullName }) => same(fullName) === same(name)) : [];
  return found.length === 1 ? found[0] : undefined;
}
