import { schemaAt } from "./schema";
import type { JsonResume } from "./types";

/**
 * Projects done at a place of work stay in `projects[]`, as JSON Resume
 * keeps them, and point at their `work[]` entry by `workId` (a cvkeeper
 * field the spec allows as an additional property). `entity` mirrors the
 * company name, so other JSON Resume tools still show it. Projects without
 * `workId` are the user's own projects.
 */

type Work = NonNullable<JsonResume["work"]>[number];
type Project = NonNullable<JsonResume["projects"]>[number];

const idSchema = schemaAt(["work", 0, "id"]);
const ID_PATTERN = new RegExp(idSchema?.pattern ?? "^[A-Za-z0-9_-]+$");
const ID_MAX_LENGTH = idSchema?.maxLength ?? 40;

export const isValidId = (id: unknown): id is string =>
  typeof id === "string" && id.length > 0 && id.length <= ID_MAX_LENGTH && ID_PATTERN.test(id);

/** A new id for a work entry: 10 random letters and digits. */
export function newWorkId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

/** A company name as names are compared: case and outer spaces ignored. */
const nameKey = (name: unknown) =>
  typeof name === "string" ? name.trim().toLocaleLowerCase() : "";

/** Whether a project started within the period of a work entry. */
function startedDuring(project: Project, work: Work): boolean {
  const start = project.startDate;
  if (!start) return false;
  if (work.startDate && start < work.startDate) return false;
  if (work.endDate && start > work.endDate) return false;
  return true;
}

/**
 * The entry of `work` a project with no `workId` belongs to, judged by its
 * `entity`: the entry with that company name, and of several, the one the
 * project started during, else the first.
 */
function employerByName(project: Project, work: Work[]): Work | undefined {
  const key = nameKey(project.entity);
  if (!key) return undefined;
  const candidates = work.filter((item) => nameKey(item.name) === key);
  return candidates.find((item) => startedDuring(project, item)) ?? candidates[0];
}

/**
 * Makes the links of a document whole, as it comes from the server or a
 * file: every work entry gets a valid id unique in the document, a `workId`
 * that names no entry is dropped, and linked projects get the company name
 * as `entity`. A document whose work entries have no ids at all (made by
 * another tool, or before projects were linked) has its projects linked by
 * `entity`, once; after that `workId` alone decides. `assignedIds` are ids
 * the import gave to work entries (see `hoistNestedProjects`): they do not
 * count as ids of the document, and projects linked by them stay linked.
 */
export function linkProjects(
  content: JsonResume,
  assignedIds: readonly string[] = [],
): { content: JsonResume; linked: number } {
  const work = content.work ?? [];
  const projects = content.projects;
  const assigned = new Set(assignedIds);
  const byName =
    work.length > 0 &&
    work.every((item) => item.id === undefined || assigned.has(item.id));

  const seen = new Set<string>();
  const nextWork = work.map((item) => {
    if (isValidId(item.id) && !seen.has(item.id)) {
      seen.add(item.id);
      return item;
    }
    let id = newWorkId();
    while (seen.has(id)) id = newWorkId();
    seen.add(id);
    return { ...item, id };
  });

  let linked = 0;
  const nextProjects = projects?.map((project) => {
    let employer: Work | undefined;
    if (byName) {
      employer = assignedEmployer(project, nextWork, assigned);
      if (!employer) {
        const match = employerByName(project, work);
        employer = match && nextWork[work.indexOf(match)];
        if (employer) linked += 1;
      }
    } else if (project.workId !== undefined) {
      // Of duplicate ids, the first entry keeps the id and its projects
      employer = nextWork.find((item) => item.id === project.workId);
    }
    return withEmployer(project, employer);
  });

  return {
    content: {
      ...content,
      ...(content.work ? { work: nextWork } : {}),
      ...(nextProjects ? { projects: nextProjects } : {}),
    },
    linked,
  };
}

/** The work entry a project points at by an id the import assigned. */
function assignedEmployer(project: Project, work: Work[], assigned: Set<string>): Work | undefined {
  const id = project.workId;
  return id !== undefined && assigned.has(id) ? work.find((item) => item.id === id) : undefined;
}

/** A project linked to `employer`, or unlinked when there is none. */
function withEmployer(project: Project, employer: Work | undefined): Project {
  const rest = { ...project };
  delete rest.workId;
  if (!employer) return rest;
  return employer.name
    ? { ...rest, workId: employer.id, entity: employer.name }
    : { ...rest, workId: employer.id };
}

/** Indexes in `projects` of the projects done at a work entry. */
export function projectsOf(content: JsonResume, workId: string | undefined): number[] {
  if (!workId) return [];
  return (content.projects ?? []).flatMap((project, index) =>
    project.workId === workId ? [index] : [],
  );
}

/** Indexes in `projects` of the projects linked to no work entry. */
export function ownProjects(content: JsonResume): number[] {
  const ids = new Set((content.work ?? []).map((item) => item.id));
  return (content.projects ?? []).flatMap((project, index) =>
    project.workId !== undefined && ids.has(project.workId) ? [] : [index],
  );
}

/** Renames a work entry; its projects take the new name as `entity`. */
export function renameWork(content: JsonResume, workIndex: number, name: string | undefined): JsonResume {
  const work = [...(content.work ?? [])];
  const entry = work[workIndex];
  if (!entry) return content;
  work[workIndex] = { ...entry, name };
  if (!entry.id || !content.projects) return { ...content, work };
  return {
    ...content,
    work,
    projects: content.projects.map((project) =>
      project.workId === entry.id ? { ...project, entity: name } : project,
    ),
  };
}

/**
 * Adds an empty project to a work entry, right after the entry's last
 * project, so `projects` stays grouped by company. Returns its index.
 */
export function addWorkProject(
  content: JsonResume,
  workIndex: number,
): { content: JsonResume; index: number } {
  const entry = content.work?.[workIndex];
  if (!entry?.id) return { content, index: -1 };
  const projects = [...(content.projects ?? [])];
  const own = projectsOf(content, entry.id);
  const index = own.length > 0 ? own[own.length - 1] + 1 : projects.length;
  projects.splice(index, 0, withEmployer({}, entry));
  return { content: { ...content, projects }, index };
}

/**
 * Removes a work entry. Its projects go with it, or stay as the user's own
 * projects, keeping the company name as `entity`.
 */
export function removeWork(
  content: JsonResume,
  workIndex: number,
  withProjects: boolean,
): JsonResume {
  const entry = content.work?.[workIndex];
  if (!entry) return content;
  const work = (content.work ?? []).filter((_, index) => index !== workIndex);
  const next: JsonResume = { ...content, work: work.length > 0 ? work : undefined };
  if (!content.projects || !entry.id) return next;
  const projects = withProjects
    ? content.projects.filter((project) => project.workId !== entry.id)
    : content.projects.map((project) =>
        project.workId === entry.id ? withEmployer(project, undefined) : project,
      );
  return { ...next, projects: projects.length > 0 ? projects : undefined };
}

/**
 * Moves a project to another work entry, or with `undefined` to the user's
 * own projects (keeping its `entity`). In `projects` it goes after the last
 * project of its new company, or to the end.
 */
export function moveProject(
  content: JsonResume,
  projectIndex: number,
  workId: string | undefined,
): JsonResume {
  const project = content.projects?.[projectIndex];
  if (!project) return content;
  const employer = workId ? content.work?.find((item) => item.id === workId) : undefined;
  if (workId && !employer) return content;

  const rest = (content.projects ?? []).filter((_, index) => index !== projectIndex);
  const moved = withEmployer(project, employer);
  const siblings = rest.flatMap((item, index) =>
    employer ? (item.workId === employer.id ? [index] : []) : [],
  );
  const at = siblings.length > 0 ? siblings[siblings.length - 1] + 1 : rest.length;
  rest.splice(at, 0, moved);
  return { ...content, projects: rest };
}

/**
 * Items a section of the editor shows: "projects" holds only the user's
 * own projects, as the projects of a work entry show inside it.
 */
export function sectionItemCount(content: JsonResume, section: keyof JsonResume): number {
  if (section === "projects") return ownProjects(content).length;
  const items = content[section];
  return Array.isArray(items) ? items.length : 0;
}

/**
 * The editor section an issue shows in, by its path (`projects[3].url`): an
 * issue of a project done at a work entry shows under "work".
 */
export function sectionOfIssue(content: JsonResume, issuePath: string): string {
  const section = issuePath.match(/^[^.[]+/)?.[0] ?? "";
  const project = issuePath.match(/^projects\[(\d+)\]/);
  if (project && !ownProjects(content).includes(Number(project[1]))) return "work";
  return section;
}
