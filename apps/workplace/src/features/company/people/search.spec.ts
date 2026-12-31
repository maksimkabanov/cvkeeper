import { describe, expect, it } from "vitest";
import { dateOf, lengthOf, readSearch, requestOf, skillsOf, writeSearch, type Asked } from "./search";

const asked = (part: Partial<Asked>): Asked => ({ skills: [], levels: {}, title: "", language: "", text: "", ...part });
const again = (part: Partial<Asked>) => readSearch(new URLSearchParams(writeSearch(asked(part)).toString()));

describe("the search in the address", () => {
  it.each<[string, Partial<Asked>]>([
    ["skills", { skills: ["C++", "Go", "R&D"] }],
    ["everything else", { title: "Backend & more", language: "English", level: "B2", text: "банк" }],
    ["levels of single skills", { skills: ["Node.js", "C++", "Go"], levels: { "Node.js": 4, "C++": 2 } }],
    ["nothing", {}],
  ])("keeps %s", (_, part) => {
    expect(again(part)).toEqual({ ...asked({}), level: undefined, ...part });
  });

  it("takes a typed list as several skills, without blank and repeated ones", () => {
    expect(skillsOf(" Go, Kubernetes,, --; go ")).toEqual(["Go", "Kubernetes"]);
  });

  it("drops what the api would refuse, and the years of older addresses", () => {
    const { skills, level } = readSearch(
      new URLSearchParams("skill=Go&years=-1&skill=Java&years=x&skill=&years=3&language=English&level=D7"),
    );
    expect(skills).toEqual(["Go", "Java"]);
    expect(level).toBeUndefined();
    const { levels } = readSearch(new URLSearchParams("skill=Go&least=9:Go&least=Go&least=3:Rust"));
    expect(levels).toEqual({});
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
    [asked({ skills: ["Go"] }), { skills: [{ name: "Go" }] }],
    [asked({ skills: ["Go", "C"], levels: { Go: 3 } }), { skills: [{ name: "Go", level: 3 }, { name: "C" }] }],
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
