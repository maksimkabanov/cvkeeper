import { describe, expect, it } from "vitest";
import { parsePrintChoice } from "./print-choice";

describe("parsePrintChoice", () => {
  it("reads back a whole choice", () => {
    const choice = {
      templateId: "classic",
      settings: {
        showPhoto: false,
        showSkillLevel: true,
        showDuration: true,
        smartPageBreaks: false,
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
