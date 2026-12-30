import { EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import { employeesLike, samePerson } from "@repo/same-person";
import type { Employee } from "../use-company";

/** Which cells of a row are the name and the email. A name may be in several columns, joined in this order. */
export type Columns = { name: number[]; email: number | undefined; header: boolean };

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What services and people call the columns, in the languages of the interface. */
const FULL_NAME = [
  "full name", "employee", "employee name", "display name", "name and surname",
  "фио", "фамилия имя", "фамилия имя отчество", "имя фамилия", "имя и фамилия", "фамилия и имя", "сотрудник", "полное имя",
  "nombre completo", "nombre y apellido", "nombre y apellidos", "apellidos y nombre", "empleado",
];
const FIRST_NAME = ["name", "first name", "given name", "имя", "nombre", "nombres"];
const LAST_NAME = ["last name", "surname", "family name", "фамилия", "apellido", "apellidos", "primer apellido"];
const EMAIL_WORDS = /mail|почт|correo/;
const WORK_WORDS = /work|corp|business|рабоч|корп|trabajo|empresa/;

const plain = (header: string) =>
  header.toLowerCase().replace(/\./g, "").replace(/[_\s-]+/g, " ").trim();

/** Guesses the columns by their headings, else by what is in them. */
export function columnsOf(rows: string[][]): Columns {
  const [first = []] = rows;
  const headings = first.map(plain);
  const find = (names: string[]) => headings.findIndex((heading) => names.includes(heading));
  const emails = headings.flatMap((heading, index) => (EMAIL_WORDS.test(heading) ? [index] : []));
  const [full, given, family] = [find(FULL_NAME), find(FIRST_NAME), find(LAST_NAME)];
  const header = !first.some((cell) => EMAIL.test(cell)) && (Math.max(full, given, family) >= 0 || emails.length > 0);

  const width = Math.max(0, ...rows.map((row) => row.length));
  const all = Array.from({ length: width }, (_, index) => index);
  const body = header ? rows.slice(1) : rows;
  const email = header
    ? (emails.find((index) => WORK_WORDS.test(headings[index] ?? "")) ?? emails[0])
    : all.find((index) => body.some((row) => EMAIL.test(row[index] ?? "")));
  const named = full >= 0 ? [full] : [given, family].filter((index) => index >= 0);
  const wordy = all.find((index) => index !== email && body.some((row) => /\p{L}/u.test(row[index] ?? "")));
  return { name: header && named.length > 0 ? named : wordy === undefined ? [] : [wordy], email, header };
}

/** Whether the row names somebody who can be compared with others. */
export const isNamed = ({ state }: Person) => state !== "noName" && state !== "wrongEmail";

export type Person = {
  /** The number of the row in the file, without the empty ones. */
  row: number;
  fullName: string;
  email: string;
  /**
   * `known`: the email is of an employee or of an earlier row. `similar`: only the name is, which may be another person's.
   */
  state: "new" | "known" | "similar" | "noName" | "wrongEmail";
  /** Whom a known or a similar one is like. */
  like?: string;
};

/** The people of the file, and which of them the company seems to have already. */
export function peopleOf(rows: string[][], { name, email, header }: Columns, employees: Employee[]): Person[] {
  const people: Person[] = [];
  rows.forEach((cells, index) => {
    if (header && index === 0) return;
    const fullName = name.map((column) => cells[column] ?? "").join(" ").replace(/\s+/g, " ").trim();
    const address = email === undefined ? "" : (cells[email] ?? "");
    if (!fullName && !address) return;
    people.push({ row: index + 1, fullName, email: address, ...stateOf(fullName, address, employees, people) });
  });
  return people;
}

function stateOf(fullName: string, email: string, employees: Employee[], before: Person[]): Pick<Person, "state" | "like"> {
  if (!fullName || fullName.length > EMPLOYEE_NAME_MAX_LENGTH) return { state: "noName" };
  if (email && (!EMAIL.test(email) || email.length > EMPLOYEE_EMAIL_MAX_LENGTH)) return { state: "wrongEmail" };
  const sameEmail = (other: string | null) => email !== "" && other?.trim().toLowerCase() === email.toLowerCase();

  const like = employeesLike(employees, { name: fullName, email });
  const exact = like.find((employee) => sameEmail(employee.email));
  if (exact) return { state: "known", like: exact.fullName };
  const valid = before.filter(isNamed);
  const repeated = valid.find((person) => sameEmail(person.email));
  if (repeated) return { state: "known", like: repeated.fullName };
  if (like[0]) return { state: "similar", like: like[0].fullName };
  // Two emails are of two people, even with one name
  const namesake = valid.find(
    (person) => !(person.email && email) && samePerson({ name: person.fullName }, { name: fullName }),
  );
  return namesake ? { state: "similar", like: namesake.fullName } : { state: "new" };
}

/** What the manager ticked or unticked, by the row; the others are as suggested. */
export type Ticks = Record<number, boolean | undefined>;

export const canAdd = ({ state }: Person) => state === "new" || state === "similar";

/** Who will be added: those wanted, from the top, while the plan has room. `over` are the wanted ones it has none for. */
export function chosenOf(people: Person[], ticks: Ticks, room: number): { chosen: Person[]; over: Set<number> } {
  const wanted = people.filter((person) => canAdd(person) && (ticks[person.row] ?? person.state === "new"));
  const places = Math.max(0, room);
  return { chosen: wanted.slice(0, places), over: new Set(wanted.slice(places).map(({ row }) => row)) };
}
