import { expect, it } from "vitest";
import { isPasswordTooLong, meetsPasswordRequirements, PASSWORD_REQUIREMENTS } from "./password";

const missing = (password: string) =>
  Object.entries(PASSWORD_REQUIREMENTS)
    .filter(([, isMet]) => !isMet(password))
    .map(([name]) => name);

it.each([
  ["", ["length", "uppercase", "lowercase", "digit"]],
  ["Passw48", ["length"]],
  ["password482", ["uppercase"]],
  ["PASSWORD482", ["lowercase"]],
  ["Password", ["digit"]],
  ["Password123", ["digit"]],
  ["Password987", ["digit"]],
  ["Password12", []],
  ["Password482", []],
  ["Пароль482", []],
])("names what a new password misses: %s", (password, names) => {
  expect(missing(password)).toEqual(names);
  expect(meetsPasswordRequirements(password)).toBe(names.length === 0);
});

it.each([
  ["72 Latin letters", "x".repeat(72), false],
  ["73 Latin letters", "x".repeat(73), true],
  ["36 Cyrillic letters", "п".repeat(36), false],
  ["37 Cyrillic letters", "п".repeat(37), true],
])("counts bytes, not letters: %s", (_case, password, tooLong) => {
  expect(isPasswordTooLong(password)).toBe(tooLong);
});
