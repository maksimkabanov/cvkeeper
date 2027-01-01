import { describe, expect, it } from "vitest";
import { describeError, HIDDEN_MESSAGE, safeMessage } from "./describe-error";

describe("describeError", () => {
  it.each([
    "Cannot read properties of undefined (reading 'work')",
    "this.mail.send is not a function",
    "fetch failed",
    "api answered 500",
    "renderer answered 404",
    "api did not answer",
    "Too many documents are being printed, try again shortly",
    "The operation was aborted due to timeout",
    "Gave up prints nobody finished",
  ])("keeps a message that cannot quote a user: %s", (message) => {
    expect(describeError(new Error(message)).message).toBe(message);
  });

  it.each([
    "Unexpected token 'A', \"Alex Morgan\" is not valid JSON",
    "Cannot create property 'x' on string 'Alex Morgan'",
    "Cannot use 'in' operator to search for 'url' in Alex Morgan",
    'Invalid `prisma.user.create()` invocation: { data: { name: "Alex Morgan" } }',
    "Can't send mail: 550 <alex@example.com> user unknown",
    "fetch failed\nAlex Morgan",
  ])("hides any other message: %s", (message) => {
    const facts = describeError(new Error(message));
    expect(facts.message).toBe(HIDDEN_MESSAGE);
    expect(JSON.stringify(facts)).not.toMatch(/alex/i);
  });

  it("takes the calls from the stack, the innermost last", () => {
    const { frames } = describeError(new TypeError("Alex"));
    const last = frames.at(-1);
    expect(last?.filename).toContain("describe-error.spec.ts");
    expect(last?.in_app).toBe(true);
    expect(last?.lineno).toBeGreaterThan(0);
    expect(frames.some((frame) => !frame.in_app)).toBe(true);
  });

  it("keeps a call in a file of Next.js with parentheses in its name", () => {
    const file =
      "/app/apps/web/.next/server/chunks/ssr/apps_web_app_[locale]_(site)_about_page_tsx_0~a._.js";
    const error = new Error("boom");
    error.stack = `Error: boom\n    at AboutPage (${file}:1:200)\n    at ${file}:2:3`;
    expect(describeError(error).frames).toEqual([
      {
        filename: file,
        function: "<anonymous>",
        lineno: 2,
        colno: 3,
        in_app: true,
      },
      {
        filename: file,
        function: "AboutPage",
        lineno: 1,
        colno: 200,
        in_app: true,
      },
    ]);
  });

  it("does not take a line of the message for a call", () => {
    const error = new Error("resume:\n    at Alex (/home/alex:1:2)\nend");
    expect(JSON.stringify(describeError(error))).not.toMatch(/alex/i);
  });

  it("lists the codes of an error and its causes", () => {
    const cause = Object.assign(new Error("connect"), { code: "ECONNREFUSED" });
    const error = Object.assign(new Error("fetch failed", { cause }), {
      code: "P2002",
    });
    expect(describeError(error).codes).toEqual(["P2002", "ECONNREFUSED"]);
    const odd = Object.assign(new Error(), { code: "Alex Morgan" });
    expect(describeError(odd).codes).toEqual([]);
  });

  it("says nothing about a thrown value that is not an error", () => {
    const facts = describeError({ name: "Alex Morgan" });
    expect(facts.type).toBe("NonError");
    expect(JSON.stringify(facts)).not.toContain("Alex");
  });

  it("keeps the messages of browsers that cannot quote a user", () => {
    for (const message of [
      "e is undefined",
      'can\'t access property "title", e.basics is undefined',
      "undefined is not an object (evaluating 'e.basics.name')",
      "Cannot destructure property 'id' of 'e' as it is undefined.",
      "Minified React error #185",
      "Failed to fetch dynamically imported module: https://cvkeeper.maxkab.com/workplace/assets/admin-users-x1.js",
      "error loading dynamically imported module: https://cvkeeper.maxkab.com/workplace/assets/admin-users-x1.js",
      "Importing a module script failed.",
      "img-src blocked an address",
      "script-src-elem blocked evil.example",
    ]) {
      expect(safeMessage(message)).toBe(message);
    }
    expect(
      safeMessage(
        "Minified React error #418; visit https://react.dev/errors/418?args[]=Alex",
      ),
    ).toBe(HIDDEN_MESSAGE);
    expect(
      safeMessage(
        "error loading dynamically imported module: https://cvkeeper.maxkab.com/a.js?name=Alex",
      ),
    ).toBe(HIDDEN_MESSAGE);
    expect(safeMessage("img-src blocked alex.example")).toBe(HIDDEN_MESSAGE);
    expect(
      safeMessage("Unexpected token 'A', \"Alex\" is not valid JSON"),
    ).toBe(HIDDEN_MESSAGE);
  });
});
