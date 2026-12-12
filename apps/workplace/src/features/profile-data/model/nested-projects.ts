import { isValidId, newWorkId } from "./employer-projects";

/**
 * Some resume tools keep the projects done at a job inside its work entry
 * (`work[].projects`), which JSON Resume does not have. On import they are
 * moved to `projects[]` and linked to their entry by `workId`, as cvkeeper
 * keeps them (see `employer-projects.ts`), instead of being dropped as an
 * unknown field.
 */

export type Hoisted = {
  /** Where the project was in the file, e.g. `work[0].projects[1]`. */
  path: string;
  name?: string;
  company?: string;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A company name as names are compared: case and outer spaces ignored. */
const nameKey = (name: unknown) =>
  typeof name === "string" ? name.trim().toLocaleLowerCase() : "";

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

/**
 * Moves the projects nested in work entries to `projects[]`, each with the
 * entry's id as `workId` and its company name as `entity`, after the other
 * projects of that company (by `workId`, or by `entity` when the entry had
 * no id), else at the end. An entry with nested projects and no usable id
 * (missing, invalid, or taken by an earlier entry) gets a new one; those
 * ids are returned, so `linkProjects` can tell them from ids of the file.
 * Items that are not objects stay where they were, to be dropped as
 * unknown fields; a `projects` section that is not a list is left alone.
 */
export function hoistNestedProjects(value: unknown): {
  value: unknown;
  hoisted: Hoisted[];
  assignedIds: string[];
} {
  const none = { value, hoisted: [], assignedIds: [] };
  if (!isPlainObject(value) || !Array.isArray(value.work)) return none;
  if (value.projects !== undefined && !Array.isArray(value.projects)) return none;

  const projects: unknown[] = [...((value.projects as unknown[] | undefined) ?? [])];
  const hoisted: Hoisted[] = [];
  const assignedIds: string[] = [];
  const seen = new Set<string>();

  const work = value.work.map((item, workIndex) => {
    if (!isPlainObject(item)) return item;
    const nested = item.projects;
    const ownId = isValidId(item.id) && !seen.has(item.id) ? item.id : undefined;
    if (ownId) seen.add(ownId);
    if (!Array.isArray(nested)) return item;

    const moved = nested.flatMap((project, index) =>
      isPlainObject(project) && Object.keys(project).length > 0 ? [{ project, index }] : [],
    );
    const kept = nested.filter((project) => !isPlainObject(project));
    const entry: Record<string, unknown> = { ...item };
    if (kept.length > 0) entry.projects = kept;
    else delete entry.projects;
    if (moved.length === 0) return entry;

    let id = ownId;
    if (!id) {
      do id = newWorkId();
      while (seen.has(id));
      seen.add(id);
      assignedIds.push(id);
      entry.id = id;
    }

    const company = text(item.name);
    const key = nameKey(item.name);
    let at = projects.length;
    for (let index = projects.length - 1; index >= 0; index -= 1) {
      const other = projects[index];
      if (!isPlainObject(other)) continue;
      const sameEntry = ownId
        ? other.workId === ownId
        : other.workId === id || (key !== "" && nameKey(other.entity) === key);
      if (sameEntry) {
        at = index + 1;
        break;
      }
    }

    const linked = moved.map(({ project, index }) => {
      hoisted.push({ path: `work[${workIndex}].projects[${index}]`, name: text(project.name), company });
      const rest = { ...project };
      delete rest.workId;
      delete rest.entity;
      return company ? { ...rest, workId: id, entity: company } : { ...rest, workId: id };
    });
    projects.splice(at, 0, ...linked);
    return entry;
  });

  return {
    value: { ...value, work, ...(value.projects !== undefined || hoisted.length > 0 ? { projects } : {}) },
    hoisted,
    assignedIds,
  };
}
