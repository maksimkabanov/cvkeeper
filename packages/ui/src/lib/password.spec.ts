import { expect, it } from "vitest";
import { isPasswordTooLong } from "./password";

it.each([
  ["72 Latin letters", "x".repeat(72), false],
  ["73 Latin letters", "x".repeat(73), true],
  ["36 Cyrillic letters", "п".repeat(36), false],
  ["37 Cyrillic letters", "п".repeat(37), true],
])("counts bytes, not letters: %s", (_case, password, tooLong) => {
  expect(isPasswordTooLong(password)).toBe(tooLong);
});
