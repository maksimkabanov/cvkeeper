import { describe, expect, it } from "vitest";
import type { Employee } from "../use-company";
import { decide, isReady, withAdded, type Choice, type Upload } from "./decisions";
import { employeesLike, samePerson } from "./same-person";

const employee = (id: string, fullName: string, email: string | null = null): Employee => ({
  id,
  fullName,
  email,
  createdAt: "",
  profiles: 0,
  hasAccount: false,
  manages: false,
});
const file = (id: string, name?: string, email?: string): Upload => ({
  id,
  status: "DONE",
  fileName: `${id}.pdf`,
  createdAt: "",
  name,
  email,
});

describe("samePerson", () => {
  it.each([
    ["Иван Петров", "Petrov Ivan"],
    ["Иванов Иван Петрович", "Ivan Ivanov"],
    ["Дмитрий Щукин", "Dmitry Shchukin"],
    ["Дмитрий Щукин", "Dmitriy Schukin"],
    ["Алексей Кузнецов", "Alexey Kuznetsov"],
    ["Александр Жуков", "Alexander Zhukov"],
    ["Юлия Чернышёва", "Yuliya Chernysheva"],
    ["Татьяна Соловьёва", "Tatyana Solovyeva"],
    ["Евгений Хохлов", "Yevgeny Khokhlov"],
    ["Олексій Шевченко", "Oleksii Shevchenko"],
    ["José García López", "Jose Garcia"],
    ["John Q. Smith", "john  SMITH"],
    ["Cher", "cher"],
  ])("takes %s for %s", (a, b) => {
    expect(samePerson({ name: a }, { name: b })).toBe(true);
    expect(samePerson({ name: b }, { name: a })).toBe(true);
  });

  it.each([
    ["Ivan Petrov", "Ivan Ivanov"],
    ["Ivan Petrovich Ivanov", "Ivan Sergeevich Ivanov"],
    ["Ivan", "Ivan Petrov"],
    ["Ivan Ivan", "Ivan Petrov"],
    ["", ""],
    ["", "Ivan Petrov"],
    ["1", "2"],
  ])("does not take %s for %s", (a, b) => {
    expect(samePerson({ name: a }, { name: b })).toBe(false);
  });

  it("knows a person by the email, whatever the name", () => {
    expect(samePerson({ name: "A B", email: "Ada@x.io " }, { name: "C D", email: "ada@x.io" })).toBe(true);
    expect(samePerson({ email: "" }, { email: "" })).toBe(false);
  });
});

describe("employeesLike", () => {
  it("prefers the email to a namesake", () => {
    const list = [employee("1", "Ivan Petrov"), employee("2", "I. Petrov", "ivan@x.io")];
    expect(employeesLike(list, { name: "Ivan Petrov", email: "ivan@x.io" }).map(({ id }) => id)).toEqual(["2"]);
  });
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
    expect(decide(files, {}, [], []).get("b")?.sameAs).toBe("a.pdf");
    const made = [{ name: "Bob Ray", email: "bob@x.io", employeeId: "new" }];
    const after = decide(files.slice(1), {}, [employee("new", "Robert Ray")], made);
    expect(after.get("b")).toMatchObject({ person: { employeeId: "new" } });
  });

  it("keeps two namesakes apart once the manager says so", () => {
    const choices: Record<string, Choice> = { b: { person: { newName: "Bob Ray" } } };
    const made = [{ name: "Bob Ray", employeeId: "new" }];
    expect(decide([file("a", "Bob Ray"), file("b", "Bob Ray")], choices, [], []).get("b")?.sameAs).toBeUndefined();
    expect(decide([file("b", "Bob Ray")], choices, [], made).get("b")?.person).toEqual({ newName: "Bob Ray" });
  });

  it("does not suggest an employee deleted after an earlier file went to them", () => {
    const made = [{ name: "Bob Ray", employeeId: "gone" }];
    expect(decide([file("b", "Bob Ray")], {}, [ada], made).get("b")?.person).toEqual({ newName: "Bob Ray" });
  });

  it("asks again when the chosen employee is gone, and replaces nothing of a new one", () => {
    const replaces = { id: "p", title: "CV", updatedAt: "" };
    const choices: Record<string, Choice> = {
      a: { person: { employeeId: "gone" }, replaces },
      b: { person: { newName: "Bob" }, replaces },
    };
    const decisions = decide([file("a"), file("b")], choices, [ada], []);
    expect(isReady(decisions.get("a")!)).toBe(false);
    expect(decisions.get("b")?.replaces).toBeUndefined();
  });
});

describe("withAdded", () => {
  const files = [file("a", "Bob Ray"), file("b", "Bob Ray"), file("c", "Bob Ray")];
  const added = [{ name: "Bob Ray", employeeId: "new" }];

  it("gives a file shown as of the same new person to the employee just added", () => {
    const shown = decide(files, {}, [], []).get("b")!;
    expect(withAdded(shown, files[1]!, added).person).toEqual({ employeeId: "new" });
    expect(withAdded(shown, files[1]!, []).person).toEqual({ newName: "Bob Ray" });
  });

  it("adds a new employee where the row shows one, whoever got an earlier file of that name", () => {
    const choices: Record<string, Choice> = { a: { person: { employeeId: "x" } }, b: { shared: true } };
    const shown = decide(files, choices, [employee("x", "Robert Roe")], []);
    expect(withAdded(shown.get("b")!, files[1]!, added).person).toEqual({ newName: "Bob Ray" });
    expect(withAdded(shown.get("c")!, files[2]!, added).person).toEqual({ employeeId: "new" });
  });
});
