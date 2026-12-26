import { describe, expect, it } from "vitest";
import type { Employee } from "../use-company";
import { chosenOf, columnsOf, peopleOf } from "./people";

const employee = (fullName: string, email: string | null = null): Employee => ({
  id: fullName,
  fullName,
  email,
  createdAt: "",
  profiles: 0,
  hasAccount: false,
  manages: false,
});

describe("columnsOf", () => {
  it.each([
    ["a full name", [["ID", "Full Name", "E-mail"]], { name: [1], email: 2, header: true }],
    ["a name in two columns", [["Фамилия", "Имя", "Рабочая почта"]], { name: [1, 0], email: 2, header: true }],
    ["a name and a surname", [["Nombre", "Apellidos", "Correo electrónico"]], { name: [0, 1], email: 2, header: true }],
    ["dots and underscores", [["Ф.И.О.", "work_email"]], { name: [0], email: 1, header: true }],
    ["the work email of two", [["Name", "Personal email", "Work email"]], { name: [0], email: 2, header: true }],
    ["no headings", [["7", "Ada Lovelace", "ada@a.co"]], { name: [1], email: 2, header: false }],
    ["names alone", [["Ada Lovelace"], ["Bob"]], { name: [0], email: undefined, header: false }],
    ["nothing", [], { name: [], email: undefined, header: false }],
  ])("finds %s", (_what, rows, columns) => {
    expect(columnsOf(rows)).toEqual(columns);
  });
});

describe("peopleOf", () => {
  const employees = [employee("Ada Lovelace", "ada@a.co"), employee("Юрий Соловьёв")];
  const columns = { name: [0], email: 1, header: false };

  it.each([
    ["Grace Hopper", "grace@a.co", "new", undefined],
    ["A. Lovelace", "ADA@a.co", "known", "Ada Lovelace"],
    // Written in the other alphabet, or with another email: a person has to look
    ["Yuri Solovyev", "y@a.co", "similar", "Юрий Соловьёв"],
    ["Ada Lovelace", "ada@other.co", "similar", "Ada Lovelace"],
    ["", "nobody@a.co", "noName", undefined],
    ["Grace Hopper", "grace at a.co", "wrongEmail", undefined],
  ])("takes %j %j for %s", (name, email, state, like) => {
    const [person] = peopleOf([[name, email]], columns, employees);
    expect([person?.state, person?.like]).toEqual([state, like]);
  });

  it("finds who is in the file twice", () => {
    const rows = [
      ["Bob Stone", "bob@a.co"],
      ["Robert Stone", "Bob@a.co"],
      ["Bob Stone", ""],
      ["Bob Stone", "another.bob@a.co"],
    ];
    expect(peopleOf(rows, columns, []).map(({ state }) => state)).toEqual(["new", "known", "similar", "similar"]);
    expect(peopleOf([rows[0]!, rows[3]!], columns, []).map(({ state }) => state)).toEqual(["new", "new"]);
  });

  it("joins a name of two columns and skips the headings", () => {
    const rows = [["Last name", "First name"], ["Hopper", "Grace"], ["", ""]];
    expect(peopleOf(rows, { name: [1, 0], email: undefined, header: true }, [])).toEqual([
      { row: 2, fullName: "Grace Hopper", email: "", state: "new" },
    ]);
  });
});

describe("chosenOf", () => {
  const people = peopleOf([["Ada One"], ["Bob Two"], ["Ada One"], ["Cat Three"], [""]], { name: [0], email: undefined, header: false }, []);
  const rows = (ticks: Record<number, boolean>, room: number) => {
    const { chosen, over } = chosenOf(people, ticks, room);
    return [chosen.map(({ row }) => row), [...over]];
  };

  it.each([
    ["the new ones", {}, 10, [1, 2, 4], []],
    ["a similar one the manager ticked", { 3: true }, 10, [1, 2, 3, 4], []],
    ["as many as fit", {}, 2, [1, 2], [4]],
    ["the next one in place of one left out", { 1: false }, 2, [2, 4], []],
    ["nobody without room", {}, -3, [], [1, 2, 4]],
  ])("adds %s", (_what, ticks, room, chosen, over) => {
    expect(rows(ticks, room)).toEqual([chosen, over]);
  });
});
