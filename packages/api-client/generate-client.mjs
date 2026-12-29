#!/usr/bin/env node
// Writes the typed client into src/generated from the OpenAPI documents of api and renderer: a class for each tag with
// a method for each route. It knows only what these documents hold and stops at anything else, so nothing is lost
// without a word. What the client does at run time is in src/core.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DOCUMENTS = ["swagger-api.json", "swagger-auth.json", "swagger-renderer.json"];
const METHODS = ["get", "put", "post", "delete", "patch"];
const HEADER = "/* Written by generate-client.mjs: do not edit */\n/* eslint-disable */\n";

const PRIMITIVES = { string: "string", number: "number", integer: "number", boolean: "boolean" };

const quoted = (text) =>
  `'${JSON.stringify(text).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
/** For a text between backticks. */
const inTemplate = (text) => text.replace(/[\\`]|\$(?=\{)/g, "\\$&");
const capitalized = (text) => text[0].toUpperCase() + text.slice(1);
/** `profile-data` and `ProfileDataController_findPage` as `profileData` and `profileDataControllerFindPage`. */
const camelCase = (text) => {
  const words = text.split(/[^A-Za-z0-9]+/).filter(Boolean).map(capitalized).join("");
  return words[0].toLowerCase() + words.slice(1);
};
const indented = (text, by = 1) => text.replace(/^(?=.)/gm, "    ".repeat(by));

function comment(lines) {
  const text = lines.flatMap((line) => line?.replaceAll("*/", "*").split("\n") ?? []).filter((line) => line.trim());
  return text.length ? `/**\n${text.map((line) => ` * ${line}`).join("\n")}\n */\n` : "";
}

/** The client for one or more documents: the text of each file by its path. */
export function clientOf(documents) {
  const services = new Map();
  for (const document of documents) {
    for (const [url, item] of Object.entries(document.paths)) {
      for (const [method, operation] of Object.entries(item)) {
        if (!METHODS.includes(method)) throw new Error(`${url}: ${method} is not supported`);
        const name = capitalized(camelCase(operation.tags[0]));
        const methods = services.get(name) ?? [];
        services.set(name, [...methods, methodOf(url, method, operation, typesOf(document))]);
      }
    }
  }
  const names = [...services.keys()].sort();
  const files = names.map((name) => [
    `services/${name}Service.ts`,
    `${HEADER}import type { CancelablePromise } from '../../core/CancelablePromise';
import { OpenAPI } from '../../core/OpenAPI';
import { request as __request } from '../../core/request';
export class ${name}Service {
${services.get(name).map((text) => indented(text)).join("\n")}
}
`,
  ]);
  const index = `${HEADER}export { ApiError } from '../core/ApiError';
export { CancelablePromise, CancelError } from '../core/CancelablePromise';
export { OpenAPI } from '../core/OpenAPI';
export type { OpenAPIConfig } from '../core/OpenAPI';

${names.map((name) => `export { ${name}Service } from './services/${name}Service';`).join("\n")}
`;
  return new Map([["index.ts", index], ...files]);
}

/** Writes the types of the schemas of a document, each in place: the client has no names for them. */
function typesOf(document) {
  const resolved = (schema) => {
    if (!schema.$ref) return schema;
    const found = document.components?.schemas?.[schema.$ref.replace("#/components/schemas/", "")];
    if (!found) throw new Error(`No schema ${schema.$ref}`);
    return found;
  };

  const withoutNull = (schema) => {
    if (schema.oneOf) return schema.oneOf.map(typeOf).join(" | ");
    // The workplace takes `true` or nothing for a yes or no
    if (schema.enum && schema.type !== "boolean") return schema.enum.map((value) => (typeof value === "string" ? quoted(value) : value)).join(" | ");
    if (schema.allOf) {
      if (schema.allOf.length > 1) throw new Error("allOf of several schemas is not supported");
      return typeOf(schema.allOf[0]);
    }
    if (schema.type === "array") return `Array<${typeOf(schema.items)}>`;
    if (schema.type === "object") {
      if (schema.properties) return objectOf(schema);
      return "Record<string, any>";
    }
    if (schema.type === "string" && schema.format === "binary") return "Blob";
    if (PRIMITIVES[schema.type]) return PRIMITIVES[schema.type];
    if (schema.type === undefined) return "any";
    throw new Error(`Schema of type ${schema.type} is not supported`);
  };

  const objectOf = ({ properties, required = [] }) => {
    const fields = Object.entries(properties).map(([name, schema]) => {
      const key = /^[A-Za-z_$][\w$]*$/.test(name) ? name : quoted(name);
      const { description } = schema.$ref ? resolved(schema) : schema;
      return `${comment([description])}${key}${required.includes(name) ? "" : "?"}: ${typeOf(schema)};\n`;
    });
    return `{\n${indented(fields.join(""))}}`;
  };

  const typeOf = (schema) => {
    const found = resolved(schema);
    return found.nullable ? `${withoutNull(found)} | null` : withoutNull(found);
  };
  return typeOf;
}

function methodOf(url, method, operation, typeOf) {
  const { operationId, summary, description, parameters = [], requestBody, responses } = operation;
  const named = parameters.map(({ name, in: place, required, description: about, schema }) => {
    if (place !== "path" && place !== "query") throw new Error(`${url}: a parameter in ${place} is not supported`);
    return { key: name, name: camelCase(name), place, about, required, type: typeOf(schema), value: schema.default };
  });
  const [mediaType, body] = Object.entries(requestBody?.content ?? {})[0] ?? [];
  const bodyName = mediaType === "multipart/form-data" ? "formData" : "requestBody";
  if (body) named.push({ name: bodyName, required: requestBody.required, type: typeOf(body.schema) });
  // Optional ones cannot stand before the others
  const isNeeded = ({ required, value }) => required && value === undefined;
  const ordered = [...named.filter(isNeeded), ...named.filter((each) => !isNeeded(each))];

  const [status, answer] = Object.entries(responses).find(([code]) => /^2\d\d$/.test(code)) ?? [];
  if (!status) throw new Error(`${url}: no answer of success`);
  const content = Object.values(answer.content ?? {})[0];
  const result = content ? typeOf(content.schema) : status === "204" ? "void" : "any";

  const literal = (value) => (typeof value === "string" ? quoted(value) : JSON.stringify(value));
  const signature = ordered.map(
    ({ name, required, type, value }) =>
      `${name}${required || value !== undefined ? "" : "?"}: ${type}${value === undefined ? "" : ` = ${literal(value)}`},\n`,
  );
  const pairs = (place) =>
    indented(
      named
        .filter((each) => each.place === place)
        .map(({ key, name }) => `${quoted(key)}: ${name},\n`)
        .join(""),
    );
  const errors = Object.entries(responses).filter(([code, { description: about }]) => about && /^[45]\d\d$/.test(code));
  const block = (name, lines) => (lines ? `${name}: {\n${lines}},\n` : "");
  const options = [
    `method: '${method.toUpperCase()}',\n`,
    `url: ${quoted(url)},\n`,
    block("path", pairs("path")),
    block("query", pairs("query")),
    body ? (bodyName === "formData" ? "formData: formData,\n" : "body: requestBody,\n") : "",
    body ? `mediaType: ${quoted(mediaType)},\n` : "",
    block("errors", indented(errors.map(([code, { description: about }]) => `${code}: \`${inTemplate(about)}\`,\n`).join(""))),
  ].join("");

  const returned = result === "Blob" ? "binary" : (PRIMITIVES[result] ?? "any");
  const about = comment([
    summary,
    description,
    ...ordered.map(({ name, about: text }) => `@param ${name}${text ? ` ${text}` : ""}`),
    result === "void" ? "@returns void" : `@returns ${returned} ${answer.description}`.trimEnd(),
    "@throws ApiError",
  ]);
  return `${about}public static ${camelCase(operationId)}(${signature.length ? `\n${indented(signature.join(""))}` : ""}): CancelablePromise<${result}> {
    return __request(OpenAPI, {
${indented(options, 2)}    });
}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = import.meta.dirname;
  const target = path.join(root, "src/generated");
  const files = clientOf(DOCUMENTS.map((file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"))));
  fs.rmSync(target, { recursive: true, force: true });
  for (const [file, text] of files) {
    fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    fs.writeFileSync(path.join(target, file), text);
  }
}
