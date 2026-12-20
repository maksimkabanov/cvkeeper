import { RESUME_FONTS, TAG_STYLES, isResumeLanguage, type ResumeSettings } from "./settings";

/** How the user printed last: the template and the settings they changed. */
export type PrintChoice = { templateId?: string; settings: ResumeSettings };

const STORAGE_KEY = "cvkeeper:print-choice";
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const FLAGS = ["showPhoto", "showSkillLevel", "smartPageBreaks"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads a stored choice. Values of an unknown kind are left out one by one:
 * the renderer rejects a request that holds one.
 */
export function parsePrintChoice(text: string | null): PrintChoice {
  let stored: unknown;
  try {
    stored = JSON.parse(text ?? "null");
  } catch {
    stored = null;
  }
  if (!isRecord(stored)) return { settings: {} };

  const own = isRecord(stored.settings) ? stored.settings : {};
  const settings: ResumeSettings = {};
  for (const flag of FLAGS) {
    const value = own[flag];
    if (typeof value === "boolean") settings[flag] = value;
  }
  if (typeof own.accentColor === "string" && HEX_COLOR.test(own.accentColor)) {
    settings.accentColor = own.accentColor;
  }
  const tagStyle = TAG_STYLES.find((style) => style === own.tagStyle);
  if (tagStyle) settings.tagStyle = tagStyle;
  const font = RESUME_FONTS.find((name) => name === own.font);
  if (font) settings.font = font;
  if (isResumeLanguage(own.language)) settings.language = own.language;

  return {
    ...(typeof stored.templateId === "string" && { templateId: stored.templateId }),
    settings,
  };
}

/** The choice kept in this browser; empty when storage is not available. */
export function loadPrintChoice(): PrintChoice {
  try {
    return parsePrintChoice(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return { settings: {} };
  }
}

/** Keeps the choice for the next print. Printing works without storage too. */
export function savePrintChoice(choice: PrintChoice): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // Storage is full or blocked: the next print starts from the defaults.
  }
}
