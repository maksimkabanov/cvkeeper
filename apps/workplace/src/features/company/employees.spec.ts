import { describe, expect, it } from "vitest";
import { namesakeOf } from "./employees";
import { testEmployee } from "./test-employee";

const employee = (fullName: string, email: string | null = null) => testEmployee(fullName, { email });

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
