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
  ru: { name: "Классический", description: "Шапка" },
};

const classic: CatalogTemplate = {
  id: "classic",
  locales,
  settings: {
    splitText: false,
    tagStyle: "pill",
    accentColor: "#1f2937",
    showPhoto: true,
  },
};

/** Offers neither colour, tags nor photo. */
const simple: CatalogTemplate = {
  id: "simple",
  locales,
  settings: { splitText: true },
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
    expect(templateText(classic, "fr").name).toBe("Classic");
  });
});

describe("offers", () => {
  it("knows what a template offers; text splitting, skill levels and language always", () => {
    expect(offers(simple, "accentColor")).toBe(false);
    expect(offers(simple, "language")).toBe(true);
    expect(offers(simple, "splitText")).toBe(true);
    expect(offers(simple, "showSkillLevel")).toBe(true);
    expect(offers(classic, "showPhoto")).toBe(true);
  });
});

describe("resolveSettings", () => {
  it("prefers own settings over the template's defaults", () => {
    expect(
      resolveSettings(classic, { accentColor: "#0f766e", language: "ru" }, "en"),
    ).toEqual({
      splitText: false,
      tagStyle: "pill",
      accentColor: "#0f766e",
      showPhoto: true,
      showSkillLevel: false,
      language: "ru",
    });
  });

  it("gives settings a template does not offer the renderer's defaults", () => {
    expect(
      resolveSettings(
        simple,
        { accentColor: "#0f766e", showPhoto: true, showSkillLevel: true },
        "es",
      ),
    ).toEqual({
      splitText: true,
      tagStyle: "plain",
      accentColor: "#1f2937",
      showPhoto: false,
      // Every template takes skill levels.
      showSkillLevel: true,
      language: "es",
    });
  });
});

describe("settingsToSave", () => {
  it("keeps only set values the template offers", () => {
    expect(
      settingsToSave(simple, {
        accentColor: "#0f766e",
        splitText: false,
        language: "ru",
        showPhoto: undefined,
      }),
    ).toEqual({ splitText: false, language: "ru" });
  });
});

describe("draftSnapshot", () => {
  const draft = {
    title: "Backend ",
    profileDataId: "pd-1",
    templateId: "simple",
    settings: { language: "ru" as const, splitText: true },
  };

  it("ignores key order, outer spaces and settings the template drops", () => {
    expect(
      draftSnapshot(
        {
          ...draft,
          title: "Backend",
          settings: { splitText: true, accentColor: "#0f766e", language: "ru" },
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
