import type { RenderTemplatesService, ResumesService } from "@repo/api-client";

/** A stored resume, as the api returns it. */
export type Resume = Awaited<
  ReturnType<typeof ResumesService.resumesControllerFindOne>
>;

/** What the list of resumes shows of one (`GET .../resumes`). */
export type ResumeSummary = Awaited<
  ReturnType<typeof ResumesService.resumesControllerFindPage>
>["items"][number];

/**
 * The list summary of a whole resume the api returned after a change
 * (duplicate), so the list updates without loading again.
 */
export function resumeSummaryOf(resume: Resume, profileDataTitle: string): ResumeSummary {
  return {
    id: resume.id,
    title: resume.title,
    templateId: resume.templateId,
    accentColor: resume.settings.accentColor ?? null,
    updatedAt: resume.updatedAt,
    profileDataId: resume.profileDataId,
    profileDataTitle,
  } as ResumeSummary;
}

export type ResumeSettings = Resume["settings"];

/** A template of the renderer's catalog (`GET /api/render/templates`). */
export type CatalogTemplate = Awaited<
  ReturnType<typeof RenderTemplatesService.templatesControllerList>
>[number];

export const RESUME_LANGUAGES = ["en", "es", "fr", "pt", "ru"] as const;
export type ResumeLanguage = (typeof RESUME_LANGUAGES)[number];

export const TAG_STYLES = ["plain", "pill"] as const;

export const RESUME_FONTS = ["arial", "times", "roboto", "inter"] as const;
export type ResumeFont = (typeof RESUME_FONTS)[number];

/** Names of the fonts, the same in every language. */
export const FONT_NAMES: Record<ResumeFont, string> = {
  arial: "Arial",
  times: "Times New Roman",
  roboto: "Roboto",
  inter: "Inter",
};

/** Each language named in itself, for the language picker. */
export const LANGUAGE_NAMES: Record<ResumeLanguage, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
  ru: "Русский",
};

export type SettingKey = keyof ResumeSettings;

/** Settings every template takes, whether it lists them or not. */
const UNIVERSAL: SettingKey[] = [
  "showSkillLevel",
  "smartPageBreaks",
  "font",
  "language",
];

/** The renderer's base defaults (apps/renderer/src/render/settings.ts). */
const BASE_DEFAULTS = {
  tagStyle: "plain",
  accentColor: "#1f2937",
  showPhoto: false,
  showSkillLevel: false,
  smartPageBreaks: true,
} as const;
const DEFAULT_FONT: ResumeFont = "arial";

export const isResumeLanguage = (value: unknown): value is ResumeLanguage =>
  (RESUME_LANGUAGES as readonly unknown[]).includes(value);

/** The resume language closest to the interface language. */
export const resumeLanguageOf = (locale: string): ResumeLanguage =>
  isResumeLanguage(locale) ? locale : "en";

/** Whether the template takes a setting. */
export const offers = (template: CatalogTemplate, key: SettingKey): boolean =>
  UNIVERSAL.includes(key) || key in template.settings;

/** Name and description of a template in the interface language. */
export const templateText = (template: CatalogTemplate, locale: string) =>
  template.locales[resumeLanguageOf(locale)];

/**
 * What a resume looks like with a template: its own settings first, then the
 * template's defaults, then the renderer's. A setting the template does not
 * offer takes the renderer's default, as the renderer does.
 */
export function resolveSettings(
  template: CatalogTemplate,
  own: ResumeSettings,
  fallbackLanguage: ResumeLanguage,
): Required<ResumeSettings> {
  const pick = <K extends keyof typeof BASE_DEFAULTS>(key: K) =>
    (offers(template, key)
      ? (own[key] ?? template.settings[key] ?? BASE_DEFAULTS[key])
      : BASE_DEFAULTS[key]) as Required<ResumeSettings>[K];
  return {
    tagStyle: pick("tagStyle"),
    accentColor: pick("accentColor"),
    showPhoto: pick("showPhoto"),
    showSkillLevel: pick("showSkillLevel"),
    smartPageBreaks: pick("smartPageBreaks"),
    font: own.font ?? DEFAULT_FONT,
    language: isResumeLanguage(own.language) ? own.language : fallbackLanguage,
  };
}

/**
 * Settings to store with a resume: the ones the user set that the template
 * offers. Settings of other templates are dropped, so switching templates
 * never leaves stale values behind.
 */
export function settingsToSave(
  template: CatalogTemplate,
  own: ResumeSettings,
): ResumeSettings {
  const kept = (Object.keys(own) as SettingKey[]).filter(
    (key) => own[key] !== undefined && offers(template, key),
  );
  return Object.fromEntries(
    kept.map((key) => [key, own[key]]),
  ) as ResumeSettings;
}

/** Fields of a resume the editor changes. */
export type ResumeDraft = Pick<
  Resume,
  "title" | "profileDataId" | "templateId" | "settings"
>;

/** What would be saved: compared with the last save to tell unsaved changes. */
export function draftSnapshot(
  draft: ResumeDraft,
  template: CatalogTemplate | undefined,
): string {
  const settings = template
    ? settingsToSave(template, draft.settings)
    : draft.settings;
  const sorted = Object.fromEntries(
    Object.entries(settings).sort(([a], [b]) => a.localeCompare(b)),
  );
  return JSON.stringify({
    title: draft.title.trim(),
    profileDataId: draft.profileDataId,
    templateId: draft.templateId,
    settings: sorted,
  });
}
