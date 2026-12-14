import { RESUME_LANGUAGES, type ResumeLanguage } from './labels';

export const TAG_STYLES = ['plain', 'pill'] as const;
export type TagStyle = (typeof TAG_STYLES)[number];

/** `#rrggbb`: the only colour form accepted, so it is safe inside CSS. */
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** How a resume is rendered, on top of its template. */
export interface RenderSettings {
  /** Allow page breaks between lines of a paragraph. */
  splitText: boolean;
  /** Tags (skills, technologies) as a comma-separated line or as pills. */
  tagStyle: TagStyle;
  /** Main colour of headings, rules and highlighted blocks. */
  accentColor: string;
  /** Show the photo of `basics.image`, when the template has a place for it. */
  showPhoto: boolean;
  /** Show `skills[].level` after the skill name, `Frontend (Expert)`. */
  showSkillLevel: boolean;
  /** Language of headings, dates and durations. */
  language: ResumeLanguage;
}

/** Settings a template offers, each with its default. */
export type TemplateSettings = Partial<Omit<RenderSettings, 'language'>>;

const BASE_DEFAULTS: RenderSettings = {
  splitText: false,
  tagStyle: 'plain',
  accentColor: '#1f2937',
  showPhoto: false,
  showSkillLevel: false,
  language: 'en',
};

/**
 * The settings a page is rendered with: the request's, then the template's
 * defaults, then the base defaults. A setting the template does not offer
 * gets the base default whatever was requested; text splitting, skill
 * levels and the language apply to every template.
 */
export function resolveSettings(
  offered: TemplateSettings,
  requested: Partial<RenderSettings> = {},
): RenderSettings {
  const pick = <K extends keyof TemplateSettings>(key: K) =>
    key in offered
      ? (requested[key] ?? offered[key] ?? BASE_DEFAULTS[key])
      : BASE_DEFAULTS[key];

  const accentColor = pick('accentColor');
  const language = requested.language ?? BASE_DEFAULTS.language;
  return {
    splitText:
      requested.splitText ?? offered.splitText ?? BASE_DEFAULTS.splitText,
    tagStyle: pick('tagStyle'),
    accentColor: HEX_COLOR.test(accentColor)
      ? accentColor
      : BASE_DEFAULTS.accentColor,
    showPhoto: pick('showPhoto'),
    showSkillLevel:
      requested.showSkillLevel ??
      offered.showSkillLevel ??
      BASE_DEFAULTS.showSkillLevel,
    language: RESUME_LANGUAGES.includes(language)
      ? language
      : BASE_DEFAULTS.language,
  };
}
