import type { Employee } from "./use-company";

const { compare } = new Intl.Collator("en", { numeric: true });

/** The order the api lists employees in. */
export const byName = (a: Employee, b: Employee) =>
  compare(a.fullName, b.fullName) || (a.id < b.id ? -1 : 1);

/** Without case and accents, so that "Jose" finds "José". */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The employees whose name or email has every word of the search, in any order. */
export function findEmployees(employees: Employee[], search: string): Employee[] {
  const words = plain(search).split(/\s+/).filter(Boolean);
  return employees.filter(({ fullName, email }) => {
    const text = plain(`${fullName} ${email ?? ""}`);
    return words.every((word) => text.includes(word));
  });
}
