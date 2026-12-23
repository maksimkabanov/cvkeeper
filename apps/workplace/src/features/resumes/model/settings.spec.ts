import { describe, expect, it } from "vitest";
import {
  draftSnapshot,
  isDefaultOrder,
  moveSection,
  offers,
  resolveSettings,
  RESUME_SECTIONS,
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
    expect(offers(simple, "showDuration")).toBe(true);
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
      showDuration: false,
      smartPageBreaks: true,
      font: "arial",
      sectionOrder: [...RESUME_SECTIONS],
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
          showDuration: true,
          smartPageBreaks: false,
          font: "inter",
        },
        "es",
      ),
    ).toEqual({
      tagStyle: "plain",
      accentColor: "#1f2937",
      showPhoto: false,
      // Every template takes skill levels, durations, page breaks and a font.
      showSkillLevel: true,
      showDuration: true,
      smartPageBreaks: false,
      font: "inter",
      sectionOrder: [...RESUME_SECTIONS],
      language: "es",
    });
  });
});

describe("the order of sections", () => {
  it("puts the sections that are not named after the others, as the renderer does", () => {
    const { sectionOrder } = resolveSettings(simple, { sectionOrder: ["languages", "work"] }, "en");
    expect(sectionOrder.slice(0, 4)).toEqual(["languages", "work", "summary", "skills"]);
    expect(sectionOrder).toHaveLength(RESUME_SECTIONS.length);
  });

  it("moves a section past the ones between, down and up", () => {
    const down = moveSection(RESUME_SECTIONS, RESUME_SECTIONS, "summary", "work");
    expect(down?.slice(0, 3)).toEqual(["skills", "work", "summary"]);
    const up = moveSection(RESUME_SECTIONS, RESUME_SECTIONS, "education", "skills");
    expect(up?.slice(0, 3)).toEqual(["summary", "education", "skills"]);
  });

  it("is nothing to store once it is the default again", () => {
    // No projects of its own: they stay fourth, and the way back is the same
    const shown = ["skills", "work", "education"] as const;
    const moved = moveSection(RESUME_SECTIONS, shown, "work", "education") ?? [];
    expect(moved.slice(0, 5)).toEqual(["summary", "skills", "education", "projects", "work"]);
    expect(isDefaultOrder(moved)).toBe(false);
    const back = ["skills", "education", "work"] as const;
    expect(moveSection(moved, back, "work", "education")).toBeUndefined();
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
