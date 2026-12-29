import { describe, expect, it } from "vitest";
import { clientOf } from "./generate-client.mjs";

const operation = {
  operationId: "NotesController_change",
  summary: "Change a note",
  tags: ["user-notes"],
  parameters: [
    { name: "notify", in: "query", required: false, schema: { type: "boolean" } },
    { name: "limit", in: "query", required: false, schema: { type: "number", default: 50 } },
    { name: "note-id", in: "path", required: true, schema: { type: "string" } },
  ],
  requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Note" } } } },
  responses: {
    200: { description: "Changed", content: { "application/json": { schema: { $ref: "#/components/schemas/Note" } } } },
    404: { description: "No such note" },
  },
};
const Note = {
  type: "object",
  required: ["text"],
  properties: {
    text: { type: "string", description: "What it says" },
    kind: { type: "string", enum: ["own", "it's"], nullable: true },
    tags: { type: "array", items: { type: "string" } },
  },
};
const clientWith = (change: object, url = "/api/notes/{note-id}") =>
  clientOf([{ paths: { [url]: { patch: { ...operation, ...change } } }, components: { schemas: { Note } } }]);
const serviceWith = (change: object, url?: string) => clientWith(change, url).get("services/UserNotesService.ts")!;

describe("clientOf", () => {
  it("writes a method with its types, the needed parameters first", () => {
    expect(serviceWith({})).toMatchInlineSnapshot(`
      "/* Written by generate-client.mjs: do not edit */
      /* eslint-disable */
      import type { CancelablePromise } from '../../core/CancelablePromise';
      import { OpenAPI } from '../../core/OpenAPI';
      import { request as __request } from '../../core/request';
      export class UserNotesService {
          /**
           * Change a note
           * @param noteId
           * @param requestBody
           * @param notify
           * @param limit
           * @returns any Changed
           * @throws ApiError
           */
          public static notesControllerChange(
              noteId: string,
              requestBody: {
                  /**
                   * What it says
                   */
                  text: string;
                  kind?: 'own' | 'it\\'s' | null;
                  tags?: Array<string>;
              },
              notify?: boolean,
              limit: number = 50,
          ): CancelablePromise<{
              /**
               * What it says
               */
              text: string;
              kind?: 'own' | 'it\\'s' | null;
              tags?: Array<string>;
          }> {
              return __request(OpenAPI, {
                  method: 'PATCH',
                  url: '/api/notes/{note-id}',
                  path: {
                      'note-id': noteId,
                  },
                  query: {
                      'notify': notify,
                      'limit': limit,
                  },
                  body: requestBody,
                  mediaType: 'application/json',
                  errors: {
                      404: \`No such note\`,
                  },
              });
          }
      }
      "
    `);
    expect(clientWith({}).get("index.ts")).toContain("export { UserNotesService } from './services/UserNotesService';");
  });

  it("lets no text of a document become code", () => {
    const evil = "'+alert(1)+'`${alert(2)}`*/alert(3)/*";
    const text = serviceWith(
      {
        summary: evil,
        responses: { 204: { description: evil }, 404: { description: evil } },
        parameters: [{ name: evil, in: "query", schema: { type: "string", default: evil, enum: [evil] } }],
      },
      `/api/${evil}`,
    );
    // Comments and quoted texts, each to its end; what is left is code
    const code = text.replace(/\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|`(?:\\.|\$(?!\{)|[^`\\$])*`/g, "");
    expect(code).toContain("notesControllerChange(");
    expect(code).not.toMatch(/alert\(/);
  });

  it.each([
    ["a header", { parameters: [{ name: "x", in: "header", schema: { type: "string" } }] }],
    ["an unknown type", { responses: { 200: { description: "", content: { json: { schema: { type: "tuple" } } } } } }],
    ["no schema of that name", { responses: { 200: { description: "", content: { json: { schema: { $ref: "#/components/schemas/Gone" } } } } } }],
  ])("stops at %s instead of leaving it out", (_what, change) => {
    expect(() => serviceWith(change)).toThrow();
  });
});
