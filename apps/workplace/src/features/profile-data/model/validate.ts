import { isStoredPhoto } from "./stored-photo";
import { resolveSchema, resumeSchema, type SchemaObject } from "./schema";
import { pathKey, type Path } from "./types";

export type IssueCode =
  | "unknownField"
  | "wrongType"
  | "tooLong"
  | "tooMany"
  | "invalidUrl"
  | "invalidImage"
  | "invalidEmail"
  | "invalidDate"
  | "invalidCountry"
  | "invalidDateTime"
  | "invalidId";

export type ResumeIssue = {
  /** e.g. `work[2].name` */
  path: string;
  code: IssueCode;
  /** The limit that was exceeded, for `tooLong` and `tooMany`. */
  limit?: number;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IMAGE_DATA_URL = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
/** ISO 8601 date with optional time, as `meta.lastModified` takes it. */
const ISO_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

/**
 * Rules the API checks that its OpenAPI document cannot express, keyed by
 * field name. The server stays the final judge; these catch the common
 * mistakes before a request.
 */
const EXTRA_FORMATS: Record<string, { pattern: RegExp; code: IssueCode }> = {
  countryCode: { pattern: /^[A-Za-z]{2}$/, code: "invalidCountry" },
  lastModified: { pattern: ISO_DATE_TIME, code: "invalidDateTime" },
};

/** Fields that link projects to work: `work[].id`, `projects[].workId`. */
const LINK_ID_FIELDS = new Set(["id", "workId"]);

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function checkString(
  value: string,
  schema: SchemaObject,
  path: Path,
): IssueCode | undefined {
  if (schema.format === "uri") {
    if (value.startsWith("data:")) {
      // Only fields whose pattern names `data:image` accept embedded images
      const allowsData = schema.pattern?.includes("data:image") ?? false;
      return allowsData && IMAGE_DATA_URL.test(value)
        ? undefined
        : "invalidImage";
    }
    if (isStoredPhoto(value) && schema.pattern?.includes("/api/photos/")) return undefined;
    return isHttpUrl(value) ? undefined : "invalidUrl";
  }
  if (schema.format === "email") {
    return EMAIL.test(value) ? undefined : "invalidEmail";
  }
  // The API gives a pattern to JSON Resume dates and to link ids
  if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
    return LINK_ID_FIELDS.has(String(path[path.length - 1])) ? "invalidId" : "invalidDate";
  }
  const extra = EXTRA_FORMATS[String(path[path.length - 1])];
  if (extra && !extra.pattern.test(value)) return extra.code;
  return undefined;
}

function walk(
  value: unknown,
  rawSchema: SchemaObject,
  path: Path,
  issues: ResumeIssue[],
): void {
  // Blank values are not sent (see `cleanResume`), so they cannot break a rule
  if (value === undefined || (typeof value === "string" && value.trim() === "")) {
    return;
  }
  const schema = resolveSchema(rawSchema);
  const issue = (code: IssueCode, limit?: number) =>
    issues.push(
      limit === undefined
        ? { path: pathKey(path), code }
        : { path: pathKey(path), code, limit },
    );

  if (schema.properties) {
    if (!isPlainObject(value)) return void issue("wrongType");
    for (const [key, child] of Object.entries(value)) {
      const childSchema = schema.properties[key];
      if (!childSchema) {
        issues.push({ path: pathKey([...path, key]), code: "unknownField" });
        continue;
      }
      walk(child, childSchema, [...path, key], issues);
    }
    return;
  }

  if (schema.type === "array") {
    if (!Array.isArray(value)) return void issue("wrongType");
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      issue("tooMany", schema.maxItems);
    }
    if (schema.items) {
      value.forEach((item, index) =>
        walk(item, schema.items as SchemaObject, [...path, index], issues),
      );
    }
    return;
  }

  if (schema.type === "string") {
    if (typeof value !== "string") return void issue("wrongType");
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      return void issue("tooLong", schema.maxLength);
    }
    const code = checkString(value, schema, path);
    if (code) issue(code);
  }
}

/**
 * Checks a resume against the limits the API publishes. Blank strings are
 * skipped, so the form state can be checked as it is and issue paths match
 * its fields; `null` is an issue, as on the server.
 */
export function validateResume(value: unknown): ResumeIssue[] {
  const issues: ResumeIssue[] = [];
  walk(value, resumeSchema, [], issues);
  return issues;
}

/**
 * Checks one part of a resume, e.g. a section or an item of it, against the
 * schema of that part. Issue paths start at the part: `[2].name`, `name`.
 */
export function validatePart(value: unknown, schema: SchemaObject): ResumeIssue[] {
  const issues: ResumeIssue[] = [];
  walk(value, schema, [], issues);
  return issues;
}

/**
 * Removes fields the API does not know, at any depth, and lists their paths.
 * Used on import, so a file from another tool can still be brought in.
 */
export function stripUnknownFields(value: unknown): {
  value: unknown;
  removed: string[];
} {
  const removed: string[] = [];

  const strip = (current: unknown, rawSchema: SchemaObject, path: Path): unknown => {
    const schema = resolveSchema(rawSchema);
    if (schema.properties && isPlainObject(current)) {
      const result: Record<string, unknown> = {};
      for (const [key, child] of Object.entries(current)) {
        const childSchema = schema.properties[key];
        if (!childSchema) {
          removed.push(pathKey([...path, key]));
          continue;
        }
        result[key] = strip(child, childSchema, [...path, key]);
      }
      return result;
    }
    if (schema.type === "array" && schema.items && Array.isArray(current)) {
      const items = schema.items;
      return current.map((item, index) => strip(item, items, [...path, index]));
    }
    return current;
  };

  return { value: strip(value, resumeSchema, []), removed };
}
