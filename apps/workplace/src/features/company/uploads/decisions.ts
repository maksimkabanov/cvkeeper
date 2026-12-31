import type { ResumeUploadsService } from "@repo/api-client";
import { EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import type { Employee } from "../use-company";
import { employeesLike, samePerson, type Named } from "@repo/same-person";

export type UploadList = Awaited<ReturnType<typeof ResumeUploadsService.uploadsControllerList>>;
export type Upload = UploadList["items"][number];

/** Whose resume it is: an employee, null for one still to be chosen, or a new one with this name. */
export type Person = { employeeId: string | null } | { newName: string };

/** A profile that gets the document of a file, as it was when the manager chose it. */
export type Replaced = { id: string; title: string; project: string; updatedAt: string };

/** What a manager has changed of what is suggested for a file. */
export type Choice = { person?: Person; replaces?: Replaced; shared?: boolean };

/** A file that became a profile on this page. */
export type Confirmed = Named & { employeeId: string };

export type Decision = {
  person: Person;
  /** Several employees fit, so none is suggested. */
  several: boolean;
  /** An earlier file of the same new employee: both profiles go to one. */
  sameAs?: string;
  replaces?: Replaced;
  shared: boolean;
};

export const isReady = ({ person }: Decision) =>
  "newName" in person ? person.newName.trim() !== "" : person.employeeId !== null;

/** An employee to add, named as in the resume. */
export const newPerson = ({ name }: Named) => ({
  newName: name?.trim().slice(0, EMPLOYEE_NAME_MAX_LENGTH) ?? "",
});

/** Whose resume a file seems to be. Files already decided on come first: they know people by two emails. */
function suggestPerson(resume: Named, employees: Employee[], confirmed: Confirmed[]) {
  const known = confirmed.find(
    (other) => samePerson(other, resume) && employees.some(({ id }) => id === other.employeeId),
  );
  if (known) return { person: { employeeId: known.employeeId }, several: false };
  const [first, ...others] = employeesLike(employees, resume);
  if (!first) return { person: newPerson(resume), several: false };
  return { person: { employeeId: others.length > 0 ? null : first.id }, several: others.length > 0 };
}

/** The choice of an employee who was deleted since is to be made again. */
const existing = (person: Person, employees: Employee[]): Person =>
  "newName" in person || employees.some(({ id }) => id === person.employeeId) ? person : { employeeId: null };

/** What becomes of each file, in the order of the list. */
export function decide(
  files: Upload[],
  choices: Record<string, Choice | undefined>,
  employees: Employee[],
  confirmed: Confirmed[],
): Map<string, Decision> {
  const decisions = new Map<string, Decision>();
  const fresh: Upload[] = [];
  for (const file of files) {
    const choice = choices[file.id];
    const suggested = suggestPerson(file, employees, confirmed);
    const chosen = choice?.person && existing(choice.person, employees);
    const person = chosen ?? suggested.person;
    const isNew = "newName" in person;
    const sameAs = isNew && !chosen ? fresh.find((other) => samePerson(other, file)) : undefined;
    if (isNew) fresh.push(file);
    decisions.set(file.id, {
      person,
      several: !choice?.person && suggested.several,
      ...(sameAs && { sameAs: sameAs.fileName }),
      ...(!isNew && choice?.replaces && { replaces: choice.replaces }),
      shared: choice?.shared ?? false,
    });
  }
  return decisions;
}

/**
 * The decision as its row shows it, when several files are confirmed at once. Only a file shown as of the same new
 * person as an earlier one goes to an employee `added` for these files: any other link would be a surprise.
 */
export function withAdded(shown: Decision, file: Named, added: Confirmed[]): Decision {
  const known = shown.sameAs !== undefined && added.find((other) => samePerson(other, file));
  return known ? { ...shown, person: { employeeId: known.employeeId } } : shown;
}
