import { describe, expect, it } from "vitest";
import { getNestedTranslation } from "@repo/i18n";
import en from "../../locales/en.json";
import es from "../../locales/es.json";
import ru from "../../locales/ru.json";
import { LIST_SECTIONS, SECTION_IDS } from "./components/sections";
import type { IssueCode } from "./model/validate";

const keysOf = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) =>
        keysOf(child, `${prefix}${key}.`),
      )
    : [prefix.slice(0, -1)];

const ISSUE_CODES: IssueCode[] = [
  "unknownField",
  "wrongType",
  "tooLong",
  "tooMany",
  "invalidUrl",
  "invalidImage",
  "invalidEmail",
  "invalidDate",
  "invalidCountry",
  "invalidDateTime",
  "invalidId",
];

describe("profile editor translations", () => {
  /** Keys of the profile pages: the profile list, find and replace, and the editor. */
  type Dictionary = Pick<typeof en, "profiles" | "profileReplace" | "profileEditor"> & {
    workplace: Pick<(typeof en)["workplace"], "profiles">;
  };
  const profileKeys = (dictionary: Dictionary) =>
    keysOf({
      profiles: dictionary.profiles,
      profileReplace: dictionary.profileReplace,
      profileEditor: dictionary.profileEditor,
      workplaceProfiles: dictionary.workplace.profiles,
    }).sort();

  it.each([
    ["ru", ru],
    ["es", es],
  ])("%s has the same profile keys as en", (_locale, dictionary) => {
    expect(profileKeys(dictionary)).toEqual(profileKeys(en));
  });

  it("names every section, field and issue", () => {
    const has = (key: string) =>
      typeof getNestedTranslation(en, `profileEditor.${key}`) === "string";

    for (const id of SECTION_IDS) {
      expect(has(`sections.${id}.title`), id).toBe(true);
      expect(has(`sections.${id}.description`), id).toBe(true);
    }
    for (const section of LIST_SECTIONS) {
      expect(has(`sections.${section.id}.add`), section.id).toBe(true);
      for (const field of section.fields) {
        const label =
          has(`sections.${section.id}.labels.${field.key}`) ||
          has(`fields.${field.key}`);
        expect(label, `${section.id}.${field.key}`).toBe(true);
      }
    }
    for (const code of ISSUE_CODES) {
      expect(has(`issues.${code}`), code).toBe(true);
    }
  });
});
