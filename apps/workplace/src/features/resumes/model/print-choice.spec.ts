import { afterEach, describe, expect, it, vi } from "vitest";
import { loadPrintChoice, parsePrintChoice, savePrintChoice } from "./print-choice";

describe("parsePrintChoice", () => {
  it("reads back a whole choice", () => {
    const choice = {
      templateId: "classic",
      settings: {
        showPhoto: false,
        showSkillLevel: true,
        smartPageBreaks: false,
        accentColor: "#0f766e",
        tagStyle: "pill" as const,
        font: "roboto" as const,
        language: "es" as const,
      },
    };
    expect(parsePrintChoice(JSON.stringify(choice))).toEqual(choice);
  });

  it.each([null, "", "{", "null", "[]", "1", '"classic"'])("takes %j as no choice", (text) => {
    expect(parsePrintChoice(text)).toEqual({ settings: {} });
  });

  it("leaves out only the values the renderer would reject", () => {
    const text = JSON.stringify({
      templateId: 5,
      settings: {
        showSkillLevel: "yes",
        showPhoto: true,
        accentColor: "red",
        tagStyle: "bubble",
        font: "comic",
        language: "de",
        // A setting of an earlier version, still stored in browsers.
        splitText: true,
      },
    });
    expect(parsePrintChoice(text)).toEqual({ settings: { showPhoto: true } });
  });
});

describe("the stored choice", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is what was saved last", () => {
    const items = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, value),
      },
    });
    expect(loadPrintChoice()).toEqual({ settings: {} });
    savePrintChoice({ templateId: "simple", settings: { language: "ru" } });
    expect(loadPrintChoice()).toEqual({ templateId: "simple", settings: { language: "ru" } });
  });

  it("is empty when the browser blocks storage", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("blocked");
      },
    });
    expect(() => savePrintChoice({ settings: {} })).not.toThrow();
    expect(loadPrintChoice()).toEqual({ settings: {} });
  });
});
