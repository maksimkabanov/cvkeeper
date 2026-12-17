import { describe, expect, it } from "vitest";
import { getNestedTranslation } from "@repo/i18n";
import en from "../../locales/en.json";
import { LIST_SECTIONS, SECTION_IDS } from "./components/sections";
import type { IssueCode } from "./model/validate";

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
