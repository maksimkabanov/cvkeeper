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
  type Dictionary = Pick<typeof en, "resumes" | "resumeEditor"> & {
    workplace: Pick<(typeof en)["workplace"], "resumes">;
  };
  const resumeKeys = (dictionary: Dictionary) =>
    keysOf({
      resumes: dictionary.resumes,
      resumeEditor: dictionary.resumeEditor,
      workplaceResumes: dictionary.workplace.resumes,
    }).sort();

  it.each([
    ["ru", ru],
    ["es", es],
  ])("%s has the same resume keys as en", (_locale, dictionary) => {
    expect(resumeKeys(dictionary)).toEqual(resumeKeys(en));
  });

  it.each([
    ["en", en],
    ["ru", ru],
    ["es", es],
  ])("%s no longer mentions the templates page", (_locale, dictionary) => {
    expect(dictionary.workplace).not.toHaveProperty("templates");
    expect(dictionary.workplace.nav).not.toHaveProperty("templates");
    expect(dictionary.workplace.dashboard.cards).not.toHaveProperty("templates");
  });
});
