import { describe, expect, it } from "vitest";
import { employeesLike, likeAnyOf, samePerson } from "./index";

const employee = (id: string, fullName: string, email: string | null = null) => ({ id, fullName, email });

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

describe("likeAnyOf", () => {
  it("finds everybody a comparison with the whole company would", () => {
    const company = [
      employee("1", "Ivan Petrov"),
      employee("2", "I. Petrov", "ivan@x.io"),
      employee("3", "Юрий Соловьёв"),
      employee("4", "Bob Stone", "bob@x.io"),
    ];
    const people = [{ name: "Ivan Petrov", email: "IVAN@x.io" }, { name: "Yuri Solovyev" }, { name: "Ann", email: "" }, {}];
    const found = likeAnyOf(company, people);
    expect(found.map(({ id }) => id)).toEqual(["1", "2", "3"]);
    for (const one of people) expect(employeesLike(found, one)).toEqual(employeesLike(company, one));
  });
});
