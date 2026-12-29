import {
  RESUME_FONTS,
  RESUME_SECTIONS,
  SKILL_LEVEL_STYLES,
  TAG_STYLES,
  isResumeLanguage,
  resolveSettings,
  resumeLanguageOf,
  settingsToSave,
  type CatalogTemplate,
  type ResumeSettings,
} from "./settings";

/** How the user printed last: the template and the settings they changed. */
export type PrintChoice = { templateId?: string; settings: ResumeSettings };

/** What a choice means with the templates of the catalog; undefined only for an empty catalog. */
export function resolveChoice(templates: CatalogTemplate[], choice: PrintChoice, locale: string) {
  // A stored template may be gone from the catalog.
  const template = templates.find(({ id }) => id === choice.templateId) ?? templates[0];
  if (!template) return undefined;
  const shown = resolveSettings(template, choice.settings, resumeLanguageOf(locale));
  return {
    templates,
    template,
    /** Every setting with the value the page shows. */
    shown,
    /** What the renderer takes. */
    request: {
      templateId: template.id,
      settings: { ...settingsToSave(template, choice.settings), language: shown.language },
    },
  };
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const FLAGS = ["showPhoto", "showSkillLevel", "showDuration", "smartPageBreaks", "showFooter"] as const;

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
  const levelStyle = SKILL_LEVEL_STYLES.find((style) => style === own.skillLevelStyle);
  if (levelStyle) settings.skillLevelStyle = levelStyle;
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
