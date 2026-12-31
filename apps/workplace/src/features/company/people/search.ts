import type { PeopleService } from "@repo/api-client";
import { insertTags, splitTags } from "../../profile-data/model/tags";

type Request = Parameters<typeof PeopleService.peopleControllerSearch>[0];
export type PeopleFound = Awaited<ReturnType<typeof PeopleService.peopleControllerSearch>>;
export type FoundPerson = PeopleFound["items"][number];
export type FoundProfile = FoundPerson["profiles"][number];
export type FoundSkill = FoundProfile["skills"][number];

export type LanguageLevel = NonNullable<NonNullable<Request["language"]>["level"]>;
export const LEVELS: LanguageLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"];

/** As the api allows. */
export const SKILLS_MAX = 10;
export const SKILL_MAX_LENGTH = 100;
export const TEXT_MAX_LENGTH = 200;

/** What is in the form; an empty part is not asked for. */
export type Asked = {
  skills: string[];
  /** The least level of a skill, by its name; one without is not asked for a level. */
  levels: Record<string, number>;
  title: string;
  language: string;
  level?: LanguageLevel;
  text: string;
};

/** A skill the api takes: one with a letter or a digit. */
export const isSkill = (name: string) => /[\p{L}\p{N}]/u.test(name);

/** "Go, Kubernetes" are two skills; one named twice counts once. */
export const skillsOf = (typed: string): string[] => insertTags([], splitTags(typed).filter(isSkill), 0, {}).tags;

/** The search in an address, so that "back" from a profile leads to the same people. Whatever does not fit is left out. */
export function readSearch(params: URLSearchParams): Asked {
  const text = (name: string) => (params.get(name) ?? "").trim().slice(0, TEXT_MAX_LENGTH);
  const skills = params
    .getAll("skill")
    .map((name) => name.trim().slice(0, SKILL_MAX_LENGTH))
    .filter(isSkill)
    .slice(0, SKILLS_MAX);
  // "4:React"
  const levels = params.getAll("least").flatMap((value) => {
    const [, level, name] = /^([1-5]):(.+)$/.exec(value) ?? [];
    return name && skills.includes(name) ? [[name, Number(level)] as const] : [];
  });
  return {
    skills,
    levels: Object.fromEntries(levels),
    title: text("title"),
    language: text("language").slice(0, SKILL_MAX_LENGTH),
    level: LEVELS.find((level) => level === params.get("level")),
    text: text("text"),
  };
}

export function writeSearch({ skills, levels, title, language, level, text }: Asked): URLSearchParams {
  const params = new URLSearchParams();
  for (const name of skills) params.append("skill", name);
  for (const name of skills) if (levels[name]) params.append("least", `${levels[name]}:${name}`);
  if (title.trim()) params.set("title", title.trim());
  if (language.trim()) {
    params.set("language", language.trim());
    if (level) params.set("level", level);
  }
  if (text.trim()) params.set("text", text.trim());
  return params;
}

/** What to send; undefined when nothing is asked for. */
export function requestOf({ skills, levels, title, language, level, text }: Asked): Request | undefined {
  if (skills.length === 0 && !title && !language && !text) return undefined;
  return {
    ...(skills.length > 0 && { skills: skills.map((name) => ({ name, ...(levels[name] && { level: levels[name] }) })) }),
    ...(title && { title }),
    ...(language && { language: { name: language, ...(level && { level }) } }),
    ...(text && { text }),
  };
}

/** "3 years 2 months" in the language of the interface. */
export function lengthOf(months: number, locale: string): string {
  const part = (count: number, unit: "year" | "month") =>
    count > 0 ? [new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(count)] : [];
  return [...part(Math.floor(months / 12), "year"), ...part(months % 12, "month")].join(" ");
}

/** A date of a resume, "Jan 2020" or "2020". */
export function dateOf(date: string, locale: string): string {
  const [year, month] = date.split("-");
  if (!month) return year;
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(Number(year), Number(month) - 1),
  );
}

/** Languages people are looked for most, to choose from; any other can be typed. */
const OFFERED = ["en", "de", "fr", "es", "pt", "it", "ru", "uk", "pl", "nl", "cs", "ro", "tr", "ar", "he", "hi", "zh", "ja"];

export function languageNames(locale: string): string[] {
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return OFFERED.map((code) => {
    const name = names.of(code) ?? code;
    return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  });
}
