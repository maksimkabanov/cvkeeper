import { describe, expect, it } from "vitest";
import {
  draftSnapshot,
  offers,
  resolveSettings,
  resumeLanguageOf,
  settingsToSave,
  templateText,
  type CatalogTemplate,
} from "./settings";

const locales = {
  en: { name: "Classic", description: "Header band" },
  es: { name: "Clásica", description: "Banda superior" },
  fr: { name: "Classique", description: "Bandeau" },
  pt: { name: "Clássico", description: "Faixa" },
  ru: { name: "Классический", description: "Шапка" },
};

const classic: CatalogTemplate = {
  id: "classic",
  locales,
  settings: {
    tagStyle: "pill",
    accentColor: "#1f2937",
    showPhoto: true,
  },
};

/** Offers neither colour, tags nor photo. */
const simple: CatalogTemplate = {
  id: "simple",
  locales,
  settings: {},
};

describe("resumeLanguageOf", () => {
  it("keeps a resume language and falls back to English", () => {
    expect(resumeLanguageOf("ru")).toBe("ru");
    expect(resumeLanguageOf("de")).toBe("en");
  });
});

describe("templateText", () => {
  it("names a template in the interface language, English otherwise", () => {
    expect(templateText(classic, "es").name).toBe("Clásica");
    expect(templateText(classic, "de").name).toBe("Classic");
  });
});

describe("offers", () => {
  it("knows what a template offers; skill levels, font and language always", () => {
    expect(offers(simple, "accentColor")).toBe(false);
    expect(offers(simple, "language")).toBe(true);
    expect(offers(simple, "font")).toBe(true);
    expect(offers(simple, "showSkillLevel")).toBe(true);
    expect(offers(simple, "smartPageBreaks")).toBe(true);
    expect(offers(classic, "showPhoto")).toBe(true);
  });
});

describe("resolveSettings", () => {
  it("prefers own settings over the template's defaults", () => {
    expect(
      resolveSettings(classic, { accentColor: "#0f766e", language: "ru" }, "en"),
    ).toEqual({
      tagStyle: "pill",
      accentColor: "#0f766e",
      showPhoto: true,
      showSkillLevel: false,
      smartPageBreaks: true,
      font: "arial",
      language: "ru",
    });
  });

  it("gives settings a template does not offer the renderer's defaults", () => {
    expect(
      resolveSettings(
        simple,
        {
          accentColor: "#0f766e",
          showPhoto: true,
          showSkillLevel: true,
          smartPageBreaks: false,
          font: "inter",
        },
        "es",
      ),
    ).toEqual({
      tagStyle: "plain",
      accentColor: "#1f2937",
      showPhoto: false,
      // Every template takes skill levels, page breaks and a font.
      showSkillLevel: true,
      smartPageBreaks: false,
      font: "inter",
      language: "es",
    });
  });
});

describe("settingsToSave", () => {
  it("keeps only set values the template offers", () => {
    expect(
      settingsToSave(simple, {
        accentColor: "#0f766e",
        showSkillLevel: true,
        font: "times",
        language: "ru",
        showPhoto: undefined,
      }),
    ).toEqual({ showSkillLevel: true, font: "times", language: "ru" });
  });
});

describe("draftSnapshot", () => {
  const draft = {
    title: "Backend ",
    profileDataId: "pd-1",
    templateId: "simple",
    settings: { language: "ru" as const, showSkillLevel: true },
  };

  it("ignores key order, outer spaces and settings the template drops", () => {
    expect(
      draftSnapshot(
        {
          ...draft,
          title: "Backend",
          settings: { showSkillLevel: true, accentColor: "#0f766e", language: "ru" },
        },
        simple,
      ),
    ).toBe(draftSnapshot(draft, simple));
  });

  it("tells a changed setting", () => {
    expect(
      draftSnapshot({ ...draft, settings: { language: "en" } }, simple),
    ).not.toBe(draftSnapshot(draft, simple));
  });
});
