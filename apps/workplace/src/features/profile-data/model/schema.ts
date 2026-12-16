import openapi from "@repo/api-client/openapi-schema.json";
import type { Path } from "./types";

/**
 * The part of an OpenAPI schema object the client reads. The API describes
 * every limit of a JSON Resume document (lengths, item counts, formats,
 * date patterns) in its OpenAPI document, so the client takes them from
 * there instead of keeping its own copy that could drift.
 */
export type SchemaObject = {
  type?: string;
  format?: string;
  pattern?: string;
  maxLength?: number;
  maxItems?: number;
  example?: unknown;
  description?: string;
  properties?: Record<string, SchemaObject>;
  required?: string[];
  items?: SchemaObject;
  $ref?: string;
  allOf?: SchemaObject[];
};

const components = (
  openapi as unknown as {
    components: { schemas: Record<string, SchemaObject> };
  }
).components.schemas;

function named(name: string): SchemaObject {
  const schema = components[name];
  if (!schema) {
    throw new Error(`OpenAPI schema "${name}" is missing: run pnpm api:generate`);
  }
  return schema;
}

/** Follows `$ref` and a single-item `allOf`, keeping the outer keywords. */
export function resolveSchema(schema: SchemaObject): SchemaObject {
  if (schema.$ref) {
    const { $ref, ...rest } = schema;
    return { ...resolveSchema(named($ref.split("/").pop() ?? "")), ...rest };
  }
  if (schema.allOf?.length === 1) {
    const { allOf, ...rest } = schema;
    return { ...resolveSchema(allOf[0]), ...rest };
  }
  return schema;
}

/** Schema of a whole JSON Resume document. */
export const resumeSchema = resolveSchema({
  $ref: "#/components/schemas/JsonResumeDto",
});

/** Schema of a profile data title. */
export const titleSchema = resolveSchema(
  resolveSchema(named("CreateProfileDataDto")).properties?.title ?? {},
);

/** Schema of the vacancy or project a profile is meant for. */
export const projectSchema = resolveSchema(
  resolveSchema(named("CreateProfileDataDto")).properties?.project ?? {},
);

/** Schema of the text to find and of its replacement: the same limit for both. */
export const replaceTextSchema = resolveSchema(
  resolveSchema(named("ReplacePreviewDto")).properties?.find ?? {},
);

/** Schema of the ids of the profiles to search: how many can be chosen. */
export const replaceProfilesSchema = resolveSchema(
  resolveSchema(named("ReplacePreviewDto")).properties?.profileIds ?? {},
);

/** Schema of the value at `path` inside a resume, if the API defines one. */
export function schemaAt(path: Path): SchemaObject | undefined {
  let schema: SchemaObject | undefined = resumeSchema;
  for (const part of path) {
    if (!schema) return undefined;
    schema =
      typeof part === "number"
        ? schema.items
        : schema.properties?.[part];
    schema = schema && resolveSchema(schema);
  }
  return schema;
}
