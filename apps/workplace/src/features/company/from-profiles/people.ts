import type { EmployeesService } from "@repo/api-client";
import { EMAIL } from "../import/people";
import { employeesLike, samePerson, type Named } from "@repo/same-person";
import type { Employee } from "../use-company";
import { newEmployeeOf, type NewEmployee } from "./resume-person";

/** A profile without an employee, and whom its resume names. */
export type Unassigned = Awaited<ReturnType<typeof EmployeesService.employeesControllerProfilesWithout>>[number];

const namedIn = ({ name, email }: Unassigned) => ({ name: name ?? undefined, email: email ?? undefined });

/** What the manager has changed of a row, by its key; the rest is as suggested. */
export type Edit = Partial<NewEmployee> & {
  /** Null for a new employee. */
  employeeId?: string | null;
  ticked?: boolean;
};
export type Edits = Record<string, Edit | undefined>;

/** Why a row cannot be saved yet. */
export type RowProblem = "noName" | "wrongEmail" | "usedEmail";

/** One person with their profiles. */
export type PersonRow = NewEmployee & {
  /** The id of the first profile. */
  key: string;
  profiles: Unassigned[];
  /** Null for a new employee. */
  employeeId: string | null;
  /** The employees the resume may be of. */
  similar: Employee[];
  /** The email is still the one of the resume. */
  emailOfResume: boolean;
  problem?: RowProblem;
  ticked: boolean;
};

/** The profiles of each person, in the order of the list. Those in `apart` stand alone: the manager says they are of different people. */
export function byPerson(profiles: Unassigned[], apart: ReadonlySet<string>): Unassigned[][] {
  const people: Unassigned[][] = [];
  for (const profile of profiles) {
    const same =
      !apart.has(profile.id) &&
      people.find((others) =>
        others.some((other) => !apart.has(other.id) && samePerson(namedIn(other), namedIn(profile))),
      );
    if (same) same.push(profile);
    else people.push([profile]);
  }
  return people;
}

/** What the resumes of one person say together: the first name, and the first email that is one. */
function named(profiles: Unassigned[]): NewEmployee {
  const all = profiles.map(newEmployeeOf);
  return {
    fullName: all.find(({ fullName }) => fullName)?.fullName ?? "",
    email: all.find(({ email }) => email)?.email ?? "",
  };
}

/** Whom the server compares with the employees for the rows: the people of the resumes and the emails typed in place of theirs. */
export const comparedOf = (people: Unassigned[][], edits: Edits): Named[] =>
  people.flatMap((profiles) => {
    const { fullName, email } = named(profiles);
    const typed = edits[profiles[0]?.id ?? ""]?.email;
    return [{ name: fullName, email }, ...(typed === undefined ? [] : [{ email: typed }])];
  });

/**
 * The rows as they stand. The only employee who is alike is suggested; of several the manager chooses, so such a row is
 * not ticked by itself. An email belongs to one person: the api would give the profiles to whoever has it.
 */
export function rowsOf(people: Unassigned[][], edits: Edits, employees: Employee[]): PersonRow[] {
  const taken = new Set(employees.flatMap(({ email }) => (email ? [email.toLowerCase()] : [])));
  return people.map((profiles) => {
    const key = profiles[0]?.id ?? "";
    const edit = edits[key] ?? {};
    const suggested = named(profiles);
    const similar = employeesLike(employees, { name: suggested.fullName, email: suggested.email });
    const only = similar.length === 1 ? similar[0]?.id : undefined;
    const wanted = edit.employeeId === undefined ? (only ?? null) : edit.employeeId;
    // Deleted in the meantime
    const employeeId = employees.some(({ id }) => id === wanted) ? wanted : null;
    const fullName = edit.fullName ?? suggested.fullName;
    const email = edit.email ?? suggested.email;
    const address = email.trim().toLowerCase();
    let problem: RowProblem | undefined;
    if (employeeId === null) {
      if (!fullName.trim()) problem = "noName";
      else if (address && !EMAIL.test(address)) problem = "wrongEmail";
      else if (taken.has(address)) problem = "usedEmail";
    }
    const chosen = edit.ticked ?? (similar.length < 2 || edit.employeeId !== undefined);
    const ticked = chosen && !problem;
    // The next new one with this email is told of it
    if (ticked && employeeId === null && address) taken.add(address);
    return {
      key,
      profiles,
      employeeId,
      similar,
      fullName,
      email,
      emailOfResume: email !== "" && email === suggested.email,
      ...(problem && { problem }),
      ticked,
    };
  });
}

/** What the ticked rows ask the api for, and how many employees they add. */
export function requestOf(rows: PersonRow[]) {
  const ticked = rows.filter((row) => row.ticked);
  return {
    added: ticked.filter(({ employeeId }) => employeeId === null).length,
    profiles: ticked.reduce((count, { profiles }) => count + profiles.length, 0),
    people: ticked.map(({ profiles, employeeId, fullName, email }) => ({
      profileIds: profiles.map(({ id }) => id),
      ...(employeeId === null
        ? { newEmployee: { fullName: fullName.trim(), email: email.trim() || null } }
        : { employeeId }),
    })),
  };
}
