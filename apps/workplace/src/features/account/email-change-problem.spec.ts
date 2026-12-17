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

  it("has a text for every problem", () => {
    for (const status of [400, 403, 409, 429, 500]) {
      for (const { message } of [requestProblem(status), confirmProblem(status)]) {
        const text = message
          .split(".")
          .reduce<unknown>((part, key) => (part as Record<string, unknown>)?.[key], en);
        expect(text, message).toBeTypeOf("string");
      }
    }
  });
});
