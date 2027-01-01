import { describe, expect, it } from "vitest";
import { decide, isReady, isReadyWithOthers, withAdded, type Choice, type Confirmed, type Upload } from "./decisions";
import { testEmployee } from "../test-employee";

const employee = (id: string, fullName: string, email: string | null = null) => testEmployee(fullName, { id, email });
const file = (id: string, name?: string, email?: string): Upload => ({
  id,
  status: "DONE",
  fileName: `${id}.pdf`,
  createdAt: "",
  name,
  email,
});

const confirmed = (uploadId: string, employeeId: string, name?: string, email?: string): Confirmed => ({
  uploadId,
  fileName: `${uploadId}.pdf`,
  employeeId,
  name,
  email,
});

describe("decide", () => {
  const ada = employee("ada", "Ada Lovelace");

  it("suggests the employee, a new one, or nobody while several fit", () => {
    const twins = [employee("1", "Ivan Petrov"), employee("2", "Petrov Ivan")];
    const decisions = decide([file("a", "Ada Lovelace"), file("b", "Bob Ray"), file("c", "Иван Петров"), file("d")], {}, [ada, ...twins], []);
    expect(decisions.get("a")).toMatchObject({ person: { employeeId: "ada" }, shared: false });
    expect(decisions.get("b")).toMatchObject({ person: { newName: "Bob Ray" } });
    expect(decisions.get("c")).toMatchObject({ person: { employeeId: null }, several: true });
    expect(decisions.get("d")).toMatchObject({ person: { newName: "" } });
    expect([...decisions.values()].map(isReady)).toEqual([true, true, false, false]);
  });

  it("gives a later file of a new person to the employee made of the first one, also under a corrected name", () => {
    const files = [file("a", "Bob Ray", "bob@x.io"), file("b", "Bob Ray")];
    expect(decide(files, {}, [], []).get("b")?.sameAs).toMatchObject({ file: "a.pdf", by: "name" });
    const made = [confirmed("a", "new", "Bob Ray", "bob@x.io")];
    const after = decide(files.slice(1), {}, [employee("new", "Robert Ray")], made);
    expect(after.get("b")).toMatchObject({ person: { employeeId: "new" } });
  });

  it("keeps two namesakes apart once the manager says so", () => {
    const choices: Record<string, Choice> = { b: { person: { newName: "Bob Ray" } } };
    const made = [confirmed("a", "new", "Bob Ray")];
    expect(decide([file("a", "Bob Ray"), file("b", "Bob Ray")], choices, [], []).get("b")?.sameAs).toBeUndefined();
    expect(decide([file("b", "Bob Ray")], choices, [], made).get("b")?.person).toEqual({ newName: "Bob Ray" });
  });

  it("does not suggest an employee deleted after an earlier file went to them", () => {
    const made = [confirmed("a", "gone", "Bob Ray")];
    expect(decide([file("b", "Bob Ray")], {}, [ada], made).get("b")?.person).toEqual({ newName: "Bob Ray" });
  });

  it("asks again when the chosen employee is gone, and replaces nothing of a new one", () => {
    const replaces = { id: "p", title: "CV", project: "", updatedAt: "" };
    const choices: Record<string, Choice> = {
      a: { person: { employeeId: "gone" }, replaces },
      b: { person: { newName: "Bob" }, replaces },
    };
    const decisions = decide([file("a"), file("b")], choices, [ada], []);
    expect(isReady(decisions.get("a")!)).toBe(false);
    expect(decisions.get("b")?.replaces).toBeUndefined();
  });
});

describe("why an employee is suggested", () => {
  const bob = employee("bob", "Bob Ray", "bob@work.io");
  const other = employee("other", "Robert Roe", "roe@work.io");

  it.each([
    { reason: "the work email", name: "B. R.", email: "Bob@Work.io", id: "bob", match: { by: "email" } },
    { reason: "only the name", name: "Bob Ray", id: "bob", match: { by: "name" } },
    { reason: "the name with another email", name: "Bob Ray", email: "bob@home.io", id: "bob", match: { by: "name" } },
    {
      reason: "the email of a confirmed file",
      name: "Bob Ray",
      email: "al@home.io",
      made: confirmed("a", "other", "Al Poe", "al@home.io"),
      id: "other",
      match: { by: "email", file: "a.pdf" },
    },
    {
      reason: "the name in a confirmed file",
      name: "Al Poe",
      made: confirmed("a", "other", "Al Poe", "al@home.io"),
      id: "other",
      match: { by: "name", file: "a.pdf" },
    },
    {
      reason: "the work email rather than the name in a confirmed file",
      name: "Bob Ray",
      email: "bob@work.io",
      made: confirmed("a", "other", "Bob Ray", "bob@home.io"),
      id: "bob",
      match: { by: "email" },
    },
  ])("tells of $reason", ({ name, email, made, id, match }) => {
    const decision = decide([file("f", name, email)], {}, [bob, other], made ? [made] : []).get("f")!;
    expect(decision.person).toEqual({ employeeId: id });
    expect(decision.match).toEqual(match);
    expect(isReady(decision)).toBe(true);
    expect(isReadyWithOthers(decision)).toBe(match.by === "email");
  });

  it("confirms a namesake with the others once the manager has confirmed or chosen the person", () => {
    const after = (choice: Choice) => decide([file("f", "Bob Ray")], { f: choice }, [bob, other], []).get("f")!;
    expect(isReadyWithOthers(after({ shared: true }))).toBe(false);
    expect(after({ person: { employeeId: "bob" } }).match).toEqual({ by: "name" });
    expect(after({ person: { employeeId: "other" } }).match).toBeUndefined();
    for (const person of [{ employeeId: "bob" }, { employeeId: "other" }, { newName: "Bob Ray" }]) {
      expect(isReadyWithOthers(after({ person }))).toBe(true);
    }
  });
});

describe("files of one new employee", () => {
  const files = [file("a", "Bob Ray", "1@x.io"), file("b", "Bob Ray", "2@x.io"), file("c", "Bob Ray", "2@x.io")];
  const added = new Map([["a", "new"]]);

  it("confirms together those with the same email, and those with only the same name once that is checked", () => {
    const shown = decide(files, {}, [], []);
    expect([...shown.values()].map(isReadyWithOthers)).toEqual([true, false, true]);
    expect(shown.get("c")?.sameAs).toMatchObject({ file: "b.pdf", by: "email" });
    const checked = decide(files, { b: { sameAs: "a" } }, [], []);
    expect([...checked.values()].map(isReadyWithOthers)).toEqual([true, true, true]);
  });

  it("gives the employee just added the files that are surely theirs, never those of a namesake", () => {
    const shown = decide(files, {}, [], []);
    expect(withAdded(shown.get("c")!, added).person).toEqual({ newName: "Bob Ray" });
    const checked = decide(files, { b: { sameAs: "a" } }, [], []);
    expect(withAdded(checked.get("b")!, added).person).toEqual({ employeeId: "new" });
    expect(withAdded(checked.get("c")!, added).person).toEqual({ employeeId: "new" });
    expect(withAdded(checked.get("b")!, new Map()).person).toEqual({ newName: "Bob Ray" });
  });

  it("does not ask again about a checked file when the earlier one was confirmed by itself", () => {
    const made = [confirmed("a", "new", "Bob Ray", "1@x.io")];
    const after = (choice?: Choice) => decide([files[1]!], { b: choice }, [employee("new", "Bob Ray")], made).get("b")!;
    expect(isReadyWithOthers(after())).toBe(false);
    expect(after({ sameAs: "a" }).person).toEqual({ employeeId: "new" });
    expect(isReadyWithOthers(after({ sameAs: "a" }))).toBe(true);
  });

  it("adds a new employee where the row shows one, whoever got an earlier file of that name", () => {
    const choices: Record<string, Choice> = { a: { person: { employeeId: "x" } } };
    const shown = decide(files, choices, [employee("x", "Robert Roe")], []);
    expect(withAdded(shown.get("b")!, new Map([["a", "x"]])).person).toEqual({ newName: "Bob Ray" });
  });
});
