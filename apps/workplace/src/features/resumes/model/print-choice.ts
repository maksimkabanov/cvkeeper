import {
  RESUME_FONTS,
  RESUME_SECTIONS,
  TAG_STYLES,
  isResumeLanguage,
  type ResumeSettings,
} from "./settings";

/** How the user printed last: the template and the settings they changed. */
export type PrintChoice = { templateId?: string; settings: ResumeSettings };

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const FLAGS = ["showPhoto", "showSkillLevel", "showDuration", "smartPageBreaks"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads a stored choice. Values of an unknown kind are left out one by one:
 * the renderer rejects a request that holds one.
 */
export function parsePrintChoice(stored: unknown): PrintChoice {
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
  if (Array.isArray(own.sectionOrder)) {
    const stored = new Set<unknown>(own.sectionOrder);
    const order = [...stored].flatMap(
      (name) => RESUME_SECTIONS.find((section) => section === name) ?? [],
    );
    if (order.length > 0) settings.sectionOrder = order;
  }
  if (isResumeLanguage(own.language)) settings.language = own.language;

  return {
    ...(typeof stored.templateId === "string" && { templateId: stored.templateId }),
    settings,
  };
}
