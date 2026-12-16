import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import es from "../../locales/es.json";
import ru from "../../locales/ru.json";

const keysOf = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) =>
        keysOf(child, `${prefix}${key}.`),
      )
    : [prefix.slice(0, -1)];

describe("resume translations", () => {
  type Dictionary = Pick<typeof en, "resumes" | "resumeEditor" | "templates" | "print"> & {
    workplace: Pick<(typeof en)["workplace"], "resumes" | "nav" | "dashboard">;
  };
  const resumeKeys = (dictionary: Dictionary) =>
    keysOf({
      resumes: dictionary.resumes,
      resumeEditor: dictionary.resumeEditor,
      templates: dictionary.templates,
      print: dictionary.print,
      workplaceResumes: dictionary.workplace.resumes,
      nav: dictionary.workplace.nav,
      dashboard: dictionary.workplace.dashboard,
    }).sort();

  it.each([
    ["ru", ru],
    ["es", es],
  ])("%s has the same resume keys as en", (_locale, dictionary) => {
    expect(resumeKeys(dictionary)).toEqual(resumeKeys(en));
  });
});
