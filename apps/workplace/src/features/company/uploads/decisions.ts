import type { ResumeUploadsService } from "@repo/api-client";
import { EMPLOYEE_NAME_MAX_LENGTH } from "../employees";
import type { Employee } from "../use-company";
import { employeesLike, sameEmail, samePerson, type Named } from "@repo/same-person";

export type UploadList = Awaited<ReturnType<typeof ResumeUploadsService.uploadsControllerList>>;
export type Upload = UploadList["items"][number];

/** Whose resume it is: an employee, null for one still to be chosen, or a new one with this name. */
export type Person = { employeeId: string | null } | { newName: string };

/** A profile that gets the document of a file, as it was when the manager chose it. */
export type Replaced = { id: string; title: string; project: string; updatedAt: string };

/** What a manager has changed of what is suggested for a file. */
export type Choice = {
  person?: Person;
  /** The id of an earlier file that is of the same person, as the manager has checked. */
  sameAs?: string;
  replaces?: Replaced;
  shared?: boolean;
};

/** A file that became a profile on this page. */
export type Confirmed = Named & { uploadId: string; fileName: string; employeeId: string };

/** What is the same: the email, which is exact, or only the name, which two people may share. */
type By = "email" | "name";

export type Decision = {
  person: Person;
  /** Several employees fit, so none is suggested. */
  several: boolean;
  /** Why this employee is suggested; `file` when it is what an earlier, confirmed file says, not the list of employees. */
  match?: { by: By; file?: string };
  /** An earlier file that seems to be of the same new employee. */
  sameAs?: { id: string; file: string; by: By };
  /** Suggested by the name alone, and the manager has not said yet that it is the same person. */
  needsCheck: boolean;
  /** The first file of the same new employee, known for sure: the file itself when there is none before it. */
  firstFile: string;
  replaces?: Replaced;
  shared: boolean;
};

export const isReady = ({ person }: Decision) =>
  "newName" in person ? person.newName.trim() !== "" : person.employeeId !== null;

/** Whether it may be confirmed with the others, without a look at the row: a namesake's resume would go to the wrong person. */
export const isReadyWithOthers = (decision: Decision) => isReady(decision) && !decision.needsCheck;

/** An employee to add, named as in the resume. */
export const newPerson = ({ name }: Named) => ({
  newName: name?.trim().slice(0, EMPLOYEE_NAME_MAX_LENGTH) ?? "",
});

type Suggested = Pick<Decision, "person" | "several" | "match">;

/** Whose resume a file seems to be. Files already decided on come first: they know people by two emails. */
function suggestPerson(resume: Named, employees: Employee[], confirmed: Confirmed[]): Suggested {
  const known = confirmed.filter(({ employeeId }) => employees.some(({ id }) => id === employeeId));
  const asIn = ({ employeeId, fileName }: Confirmed, by: By): Suggested => ({
    person: { employeeId },
    several: false,
    match: { by, file: fileName },
  });
  const byEmail = known.find(({ email }) => sameEmail(email, resume.email));
  if (byEmail) return asIn(byEmail, "email");
  const [first, ...others] = employeesLike(employees, resume);
  const by = sameEmail(first?.email, resume.email) ? "email" : "name";
  const byName = by === "name" && known.find((other) => samePerson(other, resume));
  if (byName) return asIn(byName, "name");
  if (!first) return { person: newPerson(resume), several: false };
  if (others.length > 0) return { person: { employeeId: null }, several: true };
  return { person: { employeeId: first.id }, several: false, match: { by } };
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
    const chosen = (choice?.person && existing(choice.person, employees)) ?? personOf(choice?.sameAs, employees, confirmed);
    const person = chosen ?? suggested.person;
    const isNew = "newName" in person;
    const sameAs = isNew && !chosen ? earlierOf(file, fresh) : undefined;
    const isSame = sameAs !== undefined && (sameAs.by === "email" || choice?.sameAs === sameAs.id);
    const isSuggested =
      !isNew && "employeeId" in suggested.person && person.employeeId === suggested.person.employeeId;
    if (isNew) fresh.push(file);
    decisions.set(file.id, {
      person,
      several: !chosen && suggested.several,
      ...(isSuggested && suggested.match && { match: suggested.match }),
      ...(sameAs && { sameAs }),
      needsCheck: sameAs ? !isSame : !chosen && suggested.match?.by === "name",
      firstFile: (isSame && decisions.get(sameAs.id)?.firstFile) || file.id,
      ...(!isNew && choice?.replaces && { replaces: choice.replaces }),
      shared: choice?.shared ?? false,
    });
  }
  return decisions;
}

/** Who got the file that the manager has said is of the same person. */
function personOf(uploadId: string | undefined, employees: Employee[], confirmed: Confirmed[]): Person | undefined {
  const made = confirmed.find((other) => other.uploadId === uploadId);
  return made && employees.some(({ id }) => id === made.employeeId) ? { employeeId: made.employeeId } : undefined;
}

function earlierOf(file: Upload, fresh: Upload[]): Decision["sameAs"] {
  const byEmail = fresh.find(({ email }) => sameEmail(email, file.email));
  const earlier = byEmail ?? fresh.find((other) => samePerson(other, file));
  return earlier && { id: earlier.id, file: earlier.fileName, by: byEmail ? "email" : "name" };
}

/**
 * The decision as its row shows it, when several files are confirmed at once. Only a file that is surely of the same new
 * person as an earlier one goes to the employee `added` for that one (by `firstFile`): any other link would be a surprise.
 */
export function withAdded(shown: Decision, added: ReadonlyMap<string, string>): Decision {
  const employeeId = shown.sameAs && added.get(shown.firstFile);
  return employeeId ? { ...shown, person: { employeeId } } : shown;
}
