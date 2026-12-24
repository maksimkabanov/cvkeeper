import {
  BASICS_FIELDS,
  COUNTRY_FIELD,
  IMAGE_FIELD,
  LIST_SECTIONS,
  LOCATION_FIELDS,
  PROFILE_FIELDS,
  WORK_PROJECT_FIELDS,
  type SectionId,
} from "../../profile-data/components/sections/definitions";
import { getAt } from "../../profile-data/model/document";
import { ownProjects } from "../../profile-data/model/employer-projects";
import type { FieldDef } from "../../profile-data/model/field-rows";
import { entryPathOf } from "../../profile-data/model/entries";
import { parsePath, pathKey, type JsonResume, type Path } from "../../profile-data/model/types";
import type { Mark } from "./marks";

/** What a click on the page edits. */
export type EditTarget = {
  /** The section of the editor it belongs to. */
  section: SectionId;
  /** Where the labels of the fields are translated. */
  labels: string;
  base: Path;
  /** The fields to show first. */
  fields: FieldDef[];
  /** Every field of the entry. */
  allFields: FieldDef[];
  /** The clicked item of the only field, a list. */
  item?: number;
};

type Entry = Omit<EditTarget, "fields" | "item">;

/** The entry a path starts with, and the rest of the path. */
function entryOf(path: Path, content: JsonResume): { entry: Entry; rest: Path } | undefined {
  const [section, second, third] = path;
  if (section === "basics") {
    if (second === "location") {
      return {
        entry: {
          section,
          labels: "location",
          base: ["basics", "location"],
          allFields: [COUNTRY_FIELD, ...LOCATION_FIELDS],
        },
        rest: path.slice(2),
      };
    }
    if (second === "profiles") {
      if (typeof third !== "number") return undefined;
      return {
        entry: {
          section,
          labels: "profiles",
          base: ["basics", "profiles", third],
          allFields: PROFILE_FIELDS,
        },
        rest: path.slice(3),
      };
    }
    return {
      entry: {
        section,
        labels: section,
        base: ["basics"],
        allFields: [IMAGE_FIELD, ...BASICS_FIELDS],
      },
      rest: path.slice(1),
    };
  }

  const list = LIST_SECTIONS.find((candidate) => candidate.id === section);
  if (!list || typeof second !== "number") return undefined;
  const ofWork = list.id === "projects" && !ownProjects(content).includes(second);
  return {
    entry: {
      section: ofWork ? "work" : list.id,
      labels: list.id,
      base: [list.id, second],
      allFields: ofWork ? WORK_PROJECT_FIELDS : list.fields,
    },
    rest: path.slice(2),
  };
}

/**
 * What to edit for a mark: the fields it names, the list an item is in, or
 * the whole entry. `undefined` for a whole section and for anything the editor does not know:
 * the page the marks come from is not trusted.
 */
export function targetOf(
  mark: Pick<Mark, "path" | "fields">,
  content: JsonResume,
): EditTarget | undefined {
  const found = entryOf(parsePath(mark.path), content);
  if (!found) return undefined;
  const { entry, rest } = found;
  // An entry of a list has to be there; the basics are made as they are filled in
  const inList = typeof entry.base[entry.base.length - 1] === "number";
  if (inList && getAt(content, entry.base) === undefined) return undefined;

  if (rest.length > 0) {
    const [key, item] = rest;
    const list = entry.allFields.find((def) => def.key === key);
    if (!list || typeof item !== "number" || rest.length > 2) return undefined;
    return { ...entry, fields: [list], item };
  }
  const named = entry.allFields.filter((def) => mark.fields.includes(def.key));
  if (mark.fields.length > 0 && named.length === 0) return undefined;
  return { ...entry, fields: named.length > 0 ? named : entry.allFields };
}

/**
 * Whether a path leads to the same place in both documents: no list on its
 * way got longer, shorter or another order. The page on the screen may be a moment older than the document,
 * and a click on it must not change the neighbour of what was clicked.
 */
export function samePlace(shown: unknown, content: unknown, path: Path): boolean {
  return path.every((part, index) => {
    if (typeof part !== "number") return true;
    const [before, now] = [shown, content].map((root) => getAt(root, path.slice(0, index)));
    if (!Array.isArray(before) || !Array.isArray(now) || before.length !== now.length) return false;
    const item = JSON.stringify(before[part]);
    // What stood here was changed, unless it stands somewhere else now
    return (
      JSON.stringify(now[part]) === item || !now.some((other) => JSON.stringify(other) === item)
    );
  });
}

/**
 * Every entry the page shows, once and in the order of the page, as a mark for all of its fields. For the keyboard,
 * which has no point on the page.
 */
export function entriesOf(marks: readonly Mark[], content: JsonResume): Mark[] {
  const entries = new Map<string, Mark>();
  for (const mark of marks) {
    const path = pathKey(entryPathOf(parsePath(mark.path)));
    if (entries.has(path) || !targetOf({ path, fields: [] }, content)) continue;
    entries.set(path, { ...mark, path, fields: [] });
  }
  return [...entries.values()];
}
