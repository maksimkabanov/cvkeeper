import type { Employee } from "./use-company";

const { compare } = new Intl.Collator("en", { numeric: true });

/** As the api allows. */
export const EMPLOYEE_NAME_MAX_LENGTH = 200;
export const EMPLOYEE_EMAIL_MAX_LENGTH = 254;

/** The key of mutations that a window with a form about employees waits for: it does not close while one runs. */
export const EMPLOYEE_CHANGE = ["company", "employee-change"];

/** The order the api lists employees in. */
export const byName = (a: Employee, b: Employee) =>
  compare(a.fullName, b.fullName) || (a.id < b.id ? -1 : 1);

/** Without case and accents, so that "Jose" finds "José". */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The only employee with this name, as an imported resume gives it. */
export function namesakeOf(employees: Employee[], name: string | undefined): Employee | undefined {
  const same = (text: string) => plain(text).replace(/\s+/g, " ").trim();
  const found = name?.trim() ? employees.filter(({ fullName }) => same(fullName) === same(name)) : [];
  return found.length === 1 ? found[0] : undefined;
}

/** The employees whose name or email has every word of the search, in any order. */
export function findEmployees(employees: Employee[], search: string): Employee[] {
  const words = plain(search).split(/\s+/).filter(Boolean);
  return employees.filter(({ fullName, email }) => {
    const text = plain(`${fullName} ${email ?? ""}`);
    return words.every((word) => text.includes(word));
  });
}
