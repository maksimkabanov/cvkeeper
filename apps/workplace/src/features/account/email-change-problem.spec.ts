import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import { confirmProblem, requestProblem } from "./email-change-problem";

describe("email change problems", () => {
  it.each([
    [400, "email"],
    [403, "password"],
    [409, "email"],
    [429, "form"],
    [500, "form"],
    [undefined, "form"],
  ])("shows a request refused with %s at %s", (status, field) => {
    expect(requestProblem(status).field).toBe(field);
  });

  it.each([
    [400, "code"],
    [409, "email"],
    [429, "form"],
    [undefined, "form"],
  ])("shows a code refused with %s at %s", (status, field) => {
    expect(confirmProblem(status).field).toBe(field);
  });

  it.each(["mail", "emailCodes", "emailChanges"] as const)(
    "shows the %s limit on the form, with its date",
    (kind) => {
      const availableAt = new Date("2027-01-19T10:00:00Z");
      for (const problem of [
        requestProblem(429, { kind, availableAt }),
        confirmProblem(429, { kind, availableAt }),
      ]) {
        expect(problem).toMatchObject({ field: "form", availableAt });
        expect(problem.message).not.toBe("account.tooManyAttempts");
      }
    },
  );

  it("has a text for every problem", () => {
    const availableAt = new Date();
    const limits = (["mail", "emailCodes", "emailChanges"] as const).map(
      (kind) => requestProblem(429, { kind, availableAt }),
    );
    for (const status of [400, 403, 409, 429, 500]) {
      for (const { message } of [
        requestProblem(status),
        confirmProblem(status),
        ...limits,
      ]) {
        const text = message
          .split(".")
          .reduce<unknown>((part, key) => (part as Record<string, unknown>)?.[key], en);
        expect(text, message).toBeTypeOf("string");
      }
    }
  });
});
