import { describe, expect, it } from "vitest";
import { findEmployees, namesakeOf } from "./employees";
import type { Employee } from "./use-company";

const employee = (fullName: string, email: string | null = null): Employee => ({
  id: fullName,
  fullName,
  email,
  createdAt: "2026-01-01T00:00:00.000Z",
  profiles: 0,
  hasAccount: false,
  manages: false,
});

describe("findEmployees", () => {
  const employees = [employee("Ada Lovelace", "ada@example.com"), employee("José Núñez"), employee("Юрий Гагарин")];

  it.each([
    ["  ", ["Ada Lovelace", "José Núñez", "Юрий Гагарин"]],
    ["lovelace ada", ["Ada Lovelace"]],
    ["ADA@", ["Ada Lovelace"]],
    ["jose nunez", ["José Núñez"]],
    ["юрий", ["Юрий Гагарин"]],
    ["ada núñez", []],
    ["null", []],
  ])("finds %j", (search, names) => {
    expect(findEmployees(employees, search).map(({ fullName }) => fullName)).toEqual(names);
  });
});

describe("namesakeOf", () => {
  const john = employee("John Smith", "john@example.com");
  const employees = [employee("José Núñez"), john, { ...john, id: "2" }];

  it.each([
    [" jose  NUNEZ ", "José Núñez"],
    // Nobody can tell which of the two it is
    ["John Smith", undefined],
    ["José", undefined],
    ["", undefined],
    [undefined, undefined],
  ])("takes %j for %j", (name, found) => {
    expect(namesakeOf(employees, name)?.fullName).toBe(found);
  });
});
