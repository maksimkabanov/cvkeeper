import { describe, expect, it } from "vitest";
import { newEmployeeOf } from "./resume-person";

describe("newEmployeeOf", () => {
  it.each([
    [{ name: "  Ada \n Lovelace ", email: " ada@acme.co " }, { fullName: "Ada Lovelace", email: "ada@acme.co" }],
    [{ name: null, email: null }, { fullName: "", email: "" }],
    // The api would refuse the whole request for it
    [{ name: "Ada", email: "ada at acme" }, { fullName: "Ada", email: "" }],
    [{ name: "a".repeat(300) }, { fullName: "a".repeat(200), email: "" }],
  ])("reads %j", (resume, expected) => {
    expect(newEmployeeOf(resume)).toEqual(expected);
  });
});
