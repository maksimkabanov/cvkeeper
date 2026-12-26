import { describe, expect, it } from "vitest";
import { parsePrintChoice, resolveChoice } from "./print-choice";
import type { CatalogTemplate } from "./settings";

describe("parsePrintChoice", () => {
  it("reads back a whole choice", () => {
    const choice = {
      templateId: "classic",
      settings: {
        showPhoto: false,
        showSkillLevel: true,
        showDuration: true,
        smartPageBreaks: false,
        showFooter: false,
        accentColor: "#0f766e",
        tagStyle: "pill" as const,
        font: "roboto" as const,
        sectionOrder: ["work" as const, "skills" as const],
        language: "es" as const,
      },
    };
    expect(parsePrintChoice(choice)).toEqual(choice);
  });

  it.each([null, undefined, [], 1, "classic"])("takes %j as no choice", (stored) => {
    expect(parsePrintChoice(stored)).toEqual({ settings: {} });
  });

  it("leaves out unknown and repeated sections", () => {
    const sectionOrder = ["work", "hobbies", "skills", "work", 1];
    expect(parsePrintChoice({ settings: { sectionOrder } })).toEqual({
      settings: { sectionOrder: ["work", "skills"] },
    });
  });

  it("leaves out only the values the renderer would reject", () => {
    const stored = {
      templateId: 5,
      settings: {
        showSkillLevel: "yes",
        showPhoto: true,
        accentColor: "red",
        tagStyle: "bubble",
        font: "comic",
        sectionOrder: "work",
        language: "de",
        // A setting of an earlier version
        splitText: true,
      },
    };
    expect(parsePrintChoice(stored)).toEqual({ settings: { showPhoto: true } });
  });
});

describe("resolveChoice", () => {
  const text = { name: "", description: "" };
  const locales = { en: text, es: text, ru: text };
  const templates: CatalogTemplate[] = [
    { id: "modern", locales, settings: {} },
    { id: "classic", locales, settings: {} },
  ];

  it.each([
    ["the chosen template", "classic", "classic"],
    ["the first one in place of one that is gone", "gone", "modern"],
    ["the first one when none is chosen", undefined, "modern"],
  ])("takes %s, in the language of the interface", (_, templateId, expected) => {
    const { request } = resolveChoice(templates, { templateId, settings: {} }, "es")!;
    expect(request).toMatchObject({ templateId: expected, settings: { language: "es" } });
  });

  it("has nothing for an empty catalog", () => {
    expect(resolveChoice([], { settings: {} }, "en")).toBeUndefined();
  });
});
