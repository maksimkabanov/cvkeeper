import { parser } from "@lezer/json";
import type { SyntaxNode } from "@lezer/common";
import { cleanResume, getAt, setAt } from "../../profile-data/model/document";
import {
  ownProjects,
  replaceOwnProjects,
  replaceProject,
  replaceWork,
  replaceWorkEntry,
} from "../../profile-data/model/employer-projects";
import { resolveSchema, schemaAt, type SchemaObject } from "../../profile-data/model/schema";
import { parsePath, type JsonResume, type Path } from "../../profile-data/model/types";
import { isStoredPhoto } from "../../profile-data/model/stored-photo";
import { validatePart, type ResumeIssue } from "../../profile-data/model/validate";

/**
 * Editing a part of the resume as JSON: a section (`["skills"]`) or one item
 * of a list (`["work", 2]`, `["basics", "profiles", 0]`).
 *
 * What the form manages itself is not in the text and stays as it is: the
 * link of a project to its work entry, the id of a single work entry, and an
 * uploaded photo, whose data URL is too long to edit.
 */

type Item = Record<string, unknown>;

const isItem = (path: Path) => typeof path[path.length - 1] === "number";
/** An uploaded photo, whose address or data say nothing to a person. */
const isUploaded = (value: string | undefined) => value?.startsWith("data:") || isStoredPhoto(value);

const omit = (item: Item, ...keys: string[]): Item =>
  Object.fromEntries(Object.entries(item).filter(([key]) => !keys.includes(key)));

/** Fields of an item at `path` the text leaves out. */
function hiddenKeys(content: JsonResume, path: Path): string[] {
  if (path[0] === "work" && isItem(path)) return ["id"];
  if (path[0] === "projects") {
    const linked = isItem(path) && getAt(content, [...path, "workId"]) !== undefined;
    return linked ? ["workId", "entity"] : ["workId"];
  }
  return [];
}

/** Every field of a schema with an empty value, to fill in. */
function blankOf(rawSchema: SchemaObject): unknown {
  const schema = resolveSchema(rawSchema);
  if (schema.properties) {
    return Object.fromEntries(
      Object.entries(schema.properties).map(([key, child]) => [key, blankOf(child)]),
    );
  }
  return schema.type === "array" ? [] : "";
}

/** The value with object keys in the order of the schema, not of the database. */
function ordered(value: unknown, rawSchema: SchemaObject | undefined): unknown {
  const schema = rawSchema && resolveSchema(rawSchema);
  if (Array.isArray(value)) return value.map((item) => ordered(item, schema?.items));
  if (typeof value !== "object" || value === null) return value;
  const properties = schema?.properties ?? {};
  const keys = Object.keys(properties);
  const rank = (key: string) => (keys.includes(key) ? keys.indexOf(key) : keys.length);
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => rank(a) - rank(b))
      .map(([key, child]) => [key, ordered(child, properties[key])]),
  );
}

/** Whether the photo is left out of the text of this part. */
export const hidesPhoto = (content: JsonResume, path: Path) =>
  path[0] === "basics" && path.length === 1 && isUploaded(content.basics?.image);

/** The text to edit: the value at `path`, or every field left empty. */
export function partToJson(content: JsonResume, path: Path): string {
  const schema = schemaAt(path) ?? {};
  const hidden = hiddenKeys(content, path);
  const print = (value: unknown) => JSON.stringify(value, null, 2);
  const show = (item: unknown) => omit(cleanResume(item) as Item, ...hidden);

  if (schema.type === "array") {
    const all = (getAt(content, path) as unknown[] | undefined) ?? [];
    const items = path[0] === "projects" ? ownProjects(content).map((index) => all[index]) : all;
    if (items.length > 0) return print(ordered(items.map(show), schema));
    // The id of a work entry is made on saving
    return print([omit(blankOf(schema.items ?? {}) as Item, "id", ...hidden)]);
  }

  const item = show(getAt(content, path));
  if (hidesPhoto(content, path)) delete item.image;
  const blank = Object.keys(item).length === 0;
  return print(blank ? omit(blankOf(schema) as Item, ...hidden) : ordered(item, schema));
}

export type TextRange = { from: number; to: number };
export type JsonProblem = ResumeIssue & { range: TextRange };

export type JsonEditResult =
  | { status: "ok"; content: JsonResume }
  | { status: "syntax"; line: number; column: number; range: TextRange }
  | { status: "invalid"; problems: JsonProblem[] };

/** Where the text stops being JSON. `JSON.parse` tells it only in some browsers. */
function syntaxErrorAt(text: string): number {
  let at: number | undefined;
  parser.parse(text).iterate({
    enter: (node) => {
      if (node.type.isError && at === undefined) at = node.from;
    },
  });
  return at ?? text.length;
}

const isValue = (node: SyntaxNode) => /^(Object|Array|String|Number|True|False|Null)$/.test(node.name);

function childrenOf(node: SyntaxNode): SyntaxNode[] {
  const children: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) children.push(child);
  return children;
}

/** The place of an issue in valid JSON text: the value, or the name of an unknown field. */
function locate(text: string, base: Path, issue: ResumeIssue): TextRange {
  const keyOf = (name: SyntaxNode) => JSON.parse(text.slice(name.from, name.to)) as unknown;
  let node = childrenOf(parser.parse(text).topNode).find(isValue);
  let name: SyntaxNode | null = null;
  for (const part of [...base, ...parsePath(issue.path)]) {
    if (!node) break;
    let next: SyntaxNode | undefined;
    if (typeof part === "number") {
      next = childrenOf(node).filter(isValue)[part];
      name = null;
    } else {
      // Of repeated names the last one counts, as in `JSON.parse`
      const property = childrenOf(node)
        .filter((child) => child.name === "Property" && child.firstChild)
        .reverse()
        .find((child) => keyOf(child.firstChild!) === part);
      next = property && childrenOf(property).find(isValue);
      name = property?.firstChild ?? null;
    }
    if (!next) break;
    node = next;
  }
  const place = issue.code === "unknownField" && name ? name : node;
  return place ? { from: place.from, to: place.to } : { from: 0, to: text.length };
}

/** JSON text as it was read: `source` is the text with brackets put around it. */
type Reading = {
  value: unknown;
  source: string;
  /** How far places in `source` are from those in the text. */
  shift: number;
  /** Where `value` is inside `source`. */
  at: Path;
};

/**
 * Blanks out commas with nothing after them, in the list or in the text.
 * Strings are matched first, so commas inside them stay.
 */
const dropTrailingCommas = (text: string) =>
  text.replace(/"(?:\\.|[^"\\])*"|,(?=\s*(?:[\]}]|$))/g, (match) => (match === "," ? " " : match));

/**
 * Reads the text of a part. A section may also come the way it is copied
 * from a resume file: with its name (`"skills": [...]`, in braces or not) or
 * as items without the brackets around them. Returns the place of the error
 * when no reading is JSON.
 */
function readPart(text: string, path: Path): Reading | { errorAt: number } {
  const body = dropTrailingCommas(text);
  // Brackets around nothing would pass for an emptied section
  const wraps = isItem(path) || body.trim() === "" ? [""] : ["", "{}", "[]"];
  let errorAt = 0;
  for (const [open = "", close = ""] of wraps) {
    const source = open + body + close;
    const shift = open.length;
    try {
      const value = JSON.parse(source) as unknown;
      const name = path[0];
      const named =
        !isItem(path) &&
        typeof value === "object" &&
        value !== null &&
        Object.keys(value).length === 1 &&
        name in value;
      return named
        ? { value: (value as Item)[name], source, shift, at: [name] }
        : { value, source, shift, at: [] };
    } catch {
      // The reading that gets furthest is the one the user meant
      errorAt = Math.max(errorAt, Math.min(syntaxErrorAt(source) - shift, text.length));
    }
  }
  return { errorAt };
}

/**
 * Puts edited text back at `path`. Nothing is changed unless the text is
 * JSON and fits the API's schema of that part.
 */
export function applyPartJson(content: JsonResume, path: Path, text: string): JsonEditResult {
  const reading = readPart(text, path);
  if ("errorAt" in reading) {
    const at = reading.errorAt;
    const before = text.slice(0, at).split("\n");
    return {
      status: "syntax",
      line: before.length,
      column: before[before.length - 1].length + 1,
      range: { from: at, to: Math.min(at + 1, text.length) },
    };
  }

  const inText = (place: number) => Math.max(0, Math.min(place - reading.shift, text.length));
  const invalid = (issues: ResumeIssue[]): JsonEditResult => ({
    status: "invalid",
    problems: issues.map((issue) => {
      const { from, to } = locate(reading.source, reading.at, issue);
      return { ...issue, range: { from: inText(from), to: inText(to) } };
    }),
  });

  const schema = schemaAt(path) ?? {};
  const { value } = reading;
  // One item for a list is a list of it; `{}` is more likely a mistake
  const single =
    schema.type === "array" &&
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0;
  // A blank string passes as an empty field, but cannot stand for a whole part
  const issues: ResumeIssue[] =
    typeof value === "string"
      ? [{ path: "", code: "wrongType" }]
      : validatePart(value, single ? (schema.items ?? {}) : schema);
  if (issues.length > 0) return invalid(issues);

  const next = put(content, path, single ? [value] : value);
  // The user's own projects share their limit with those of work entries
  const maxProjects = schemaAt(["projects"])?.maxItems;
  if (maxProjects !== undefined && (next.projects?.length ?? 0) > maxProjects) {
    return invalid([{ path: "", code: "tooMany", limit: maxProjects }]);
  }
  return { status: "ok", content: next };
}

function put(content: JsonResume, path: Path, value: unknown): JsonResume {
  if (Array.isArray(value)) {
    // Items left empty, such as the one offered in an empty section, are not added
    const items = value
      .map((item) => cleanResume(item) as Item)
      .filter((item) => Object.keys(item).length > 0);
    if (path[0] === "work") return replaceWork(content, items);
    if (path[0] === "projects") return replaceOwnProjects(content, items);
    return setAt(content, path, items.length > 0 ? items : undefined);
  }

  const item = cleanResume(value) as Item;
  const index = Number(path[path.length - 1]);
  if (path[0] === "work") return replaceWorkEntry(content, index, item);
  if (path[0] === "projects") return replaceProject(content, index, item);
  if (hidesPhoto(content, path) && item.image === undefined) {
    item.image = content.basics?.image;
  }
  return setAt(content, path, item);
}
