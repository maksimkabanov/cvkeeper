import { describe, expect, it } from "vitest";
import type { Employee } from "../use-company";
import { byPerson, requestOf, rowsOf, type Unassigned } from "./people";

const profile = (id: string, name: string | null, email: string | null = null): Unassigned => ({ id, title: "CV", name, email });
const employee = (id: string, fullName: string, email: string | null = null) => ({ id, fullName, email }) as Employee;
const ids = (people: Unassigned[][]) => people.map((profiles) => profiles.map(({ id }) => id));
const alone = (...profiles: Unassigned[]) => profiles.map((one) => [one]);

describe("byPerson", () => {
  it("puts the profiles of one person together, in any alphabet", () => {
    const profiles = [profile("a", "Anna Solovyeva"), profile("b", "Bob Stone"), profile("c", "Анна Соловьева")];
    expect(ids(byPerson(profiles, new Set()))).toEqual([["a", "c"], ["b"]]);
  });

  it("takes profiles without a name for different people", () => {
    expect(ids(byPerson([profile("a", null), profile("b", null)], new Set()))).toEqual([["a"], ["b"]]);
  });

  it("keeps namesakes apart once the manager says so", () => {
    const profiles = [profile("a", "Ada Lee"), profile("b", "Ada Lee"), profile("c", "Ada Lee")];
    expect(ids(byPerson(profiles, new Set(["a", "b", "c"])))).toEqual([["a"], ["b"], ["c"]]);
  });
});

describe("rowsOf", () => {
  it("suggests a new employee with what the resumes say together", () => {
    const [row] = rowsOf([[profile("a", "Ada Lee", "no address"), profile("b", "Ada Lee", "ada@acme.co")]], {}, []);
    expect(row).toMatchObject({ employeeId: null, fullName: "Ada Lee", email: "ada@acme.co", ticked: true });
  });

  it("suggests the only employee who is alike, and lets the manager choose of several", () => {
    const people = alone(profile("a", "Ada Lee"), profile("b", "Bob Stone"));
    const rows = rowsOf(people, {}, [employee("1", "Ada Lee"), employee("2", "Bob Stone"), employee("3", "Bob Stone")]);
    expect(rows).toMatchObject([
      { employeeId: "1", ticked: true },
      { employeeId: null, ticked: false },
    ]);
    const [chosen] = rowsOf([[profile("b", "Bob Stone")]], { b: { employeeId: "3" } }, [
      employee("2", "Bob Stone"),
      employee("3", "Bob Stone"),
    ]);
    expect(chosen).toMatchObject({ employeeId: "3", ticked: true });
  });

  it.each([
    ["noName", profile("a", null), {}],
    ["wrongEmail", profile("a", "Ada Lee"), { email: "ada" }],
    // The api would link the profile to Bob without a word
    ["usedEmail", profile("a", "Ada Lee"), { email: "BOB@acme.co" }],
  ])("leaves out a row with %s", (problem, one, edit) => {
    const rows = rowsOf([[one]], { a: { ...edit, ticked: true } }, [employee("1", "Bob Stone", "bob@acme.co")]);
    expect(rows).toMatchObject([{ problem, ticked: false }]);
    expect(requestOf(rows).people).toEqual([]);
  });

  it("gives one email to one of two people taken apart", () => {
    const rows = rowsOf(alone(profile("a", "Ada Lee", "x@acme.co"), profile("b", "Ada Lee", "x@acme.co")), {}, []);
    expect(rows.map(({ problem }) => problem)).toEqual([undefined, "usedEmail"]);
  });

  it("makes a new employee of who was deleted in the meantime", () => {
    expect(rowsOf([[profile("a", "Ada Lee")]], { a: { employeeId: "gone" } }, [])[0]?.employeeId).toBeNull();
  });
});

it("asks for the ticked people only", () => {
  const people = [[profile("a", "Ada Lee"), profile("b", "Ada Lee")], [profile("c", "Bob Stone")], [profile("d", "Cy Young")]];
  const rows = rowsOf(people, { a: { fullName: " Ada L. " }, d: { ticked: false } }, [employee("1", "Bob Stone")]);
  expect(requestOf(rows)).toEqual({
    added: 1,
    profiles: 3,
    people: [
      { profileIds: ["a", "b"], newEmployee: { fullName: "Ada L.", email: null } },
      { profileIds: ["c"], employeeId: "1" },
    ],
  });
});
