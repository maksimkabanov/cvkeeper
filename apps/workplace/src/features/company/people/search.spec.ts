import { describe, expect, it } from "vitest";
import { dateOf, lengthOf, readSearch, requestOf, writeSearch, type Asked } from "./search";

const asked = (part: Partial<Asked>): Asked => ({ skills: [], title: "", language: "", text: "", ...part });
const again = (part: Partial<Asked>) => readSearch(new URLSearchParams(writeSearch(asked(part)).toString()));

describe("the search in the address", () => {
  it.each<[string, Partial<Asked>]>([
    ["skills with years and without", { skills: [{ name: "C++" }, { name: "Go", years: 3 }, { name: "R&D" }] }],
    ["everything else", { title: "Backend & more", language: "English", level: "B2", text: "банк" }],
    ["nothing", {}],
  ])("keeps %s", (_, part) => {
    expect(again(part)).toEqual({ ...asked({}), level: undefined, ...part });
  });

  it("takes a typed list as several skills and leaves out blank ones", () => {
    expect(again({ skills: [{ name: " Go, Kubernetes ", years: 2 }, { name: " " }, { name: "--" }] }).skills).toEqual([
      { name: "Go", years: 2 },
      { name: "Kubernetes", years: 2 },
    ]);
  });

  it("drops what the api would refuse", () => {
    const { skills, level } = readSearch(
      new URLSearchParams("skill=Go&years=-1&skill=Java&years=x&skill=&years=3&language=English&level=D7"),
    );
    expect(skills).toEqual([{ name: "Go" }, { name: "Java" }]);
    expect(level).toBeUndefined();
  });

  it("asks for a level only with a language", () => {
    expect(again({ level: "C1", text: "a" }).level).toBeUndefined();
  });
});

describe("requestOf", () => {
  it.each([
    [asked({}), undefined],
    [asked({ level: "B2" }), undefined],
    [asked({ text: "bank" }), { text: "bank" }],
    [asked({ language: "English", level: "B2" }), { language: { name: "English", level: "B2" } }],
    [asked({ skills: [{ name: "Go", years: 3 }] }), { skills: [{ name: "Go", years: 3 }] }],
  ])("%j is sent as %j", (search, request) => {
    expect(requestOf(search)).toEqual(request);
  });
});

describe("the time with a skill", () => {
  it.each([
    [38, "en", "3 years 2 months"],
    [12, "en", "1 year"],
    [5, "ru", "5 месяцев"],
    [24, "ru", "2 года"],
  ])("%i months in %s are %s", (months, locale, text) => {
    expect(lengthOf(months, locale).replace(/\u00a0/g, " ")).toBe(text);
  });

  it.each([
    ["2020-01-31", "Jan 2020"],
    ["2020-12", "Dec 2020"],
    ["2020", "2020"],
  ])("shows %s as %s", (date, text) => {
    expect(dateOf(date, "en")).toBe(text);
  });
});
