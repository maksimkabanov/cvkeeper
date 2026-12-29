import { DEFAULT_FONT, RESUME_FONTS, type ResumeFont } from '../fonts/fonts';
import { RESUME_LANGUAGES, type ResumeLanguage } from './labels';

export const TAG_STYLES = ['plain', 'pill'] as const;
export type TagStyle = (typeof TAG_STYLES)[number];

/** How the level of a single skill is shown: a word in brackets or five dots. */
export const SKILL_LEVEL_STYLES = ['words', 'dots'] as const;
export type SkillLevelStyle = (typeof SKILL_LEVEL_STYLES)[number];

export const SKILL_LEVEL_MAX = 5;

/** The sections of a resume under its header, in the order they are shown by default. */
export const RESUME_SECTIONS = [
  'summary',
  'skills',
  'work',
  'projects',
  'education',
  'volunteer',
  'certificates',
  'awards',
  'publications',
  'interests',
  'references',
  'languages',
] as const;
export type ResumeSection = (typeof RESUME_SECTIONS)[number];

/** `#rrggbb`: the only colour form accepted, so it is safe inside CSS. */
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** How a resume is rendered, on top of its template. */
export interface RenderSettings {
  /** Tags (skills, technologies) as a comma-separated line or as pills. */
  tagStyle: TagStyle;
  /** Main colour of headings, rules and highlighted blocks. */
  accentColor: string;
  /** Show the photo of `basics.image`, when the template has a place for it. */
  showPhoto: boolean;
  /** Show `skills[].level` after the skill name, `Frontend (Expert)`. */
  showSkillLevel: boolean;
  /**
   * How to show the `skillLevels` of the request after the skills; without it
   * they are not shown. Apart from `showSkillLevel`, as those who chose that
   * one have not agreed to show the levels of their list.
   */
  skillLevelStyle?: SkillLevelStyle;
  /** Show how long each job and separate project lasted after its dates. */
  showDuration: boolean;
  /**
   * Keep paragraphs, entries and headings together across pages. Off, the
   * content runs on to the next page like plain text, split between lines
   * wherever the page ends.
   */
  smartPageBreaks: boolean;
  /** Font of the whole page. */
  font: ResumeFont;
  /** Every section, in the order the page shows them. */
  sectionOrder: readonly ResumeSection[];
  /** Language of headings, dates and durations. */
  language: ResumeLanguage;
}

/** Settings a template offers, each with its default. */
export type TemplateSettings = Partial<
  Omit<RenderSettings, 'skillLevelStyle' | 'font' | 'sectionOrder' | 'language'>
>;

const BASE_DEFAULTS: RenderSettings = {
  tagStyle: 'plain',
  accentColor: '#1f2937',
  showPhoto: false,
  showSkillLevel: false,
  showDuration: false,
  smartPageBreaks: true,
  font: DEFAULT_FONT,
  sectionOrder: RESUME_SECTIONS,
  language: 'en',
};

/** The sections asked for, once each, then the rest in the default order. */
const completeOrder = (
  requested: readonly ResumeSection[],
): ResumeSection[] => [
  ...new Set([
    ...requested.filter((section) => RESUME_SECTIONS.includes(section)),
    ...RESUME_SECTIONS,
  ]),
];

/**
 * The settings a page is rendered with: the request's, then the template's
 * defaults, then the base defaults. A setting the template does not offer
 * gets the base default whatever was requested; skill levels, durations, page
 * breaks, the font, the order of sections and the language apply to every
 * template.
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
  const font = requested.font ?? BASE_DEFAULTS.font;
  const language = requested.language ?? BASE_DEFAULTS.language;
  return {
    tagStyle: pick('tagStyle'),
    accentColor: HEX_COLOR.test(accentColor)
      ? accentColor
      : BASE_DEFAULTS.accentColor,
    showPhoto: pick('showPhoto'),
    showSkillLevel:
      requested.showSkillLevel ??
      offered.showSkillLevel ??
      BASE_DEFAULTS.showSkillLevel,
    skillLevelStyle: requested.skillLevelStyle,
    showDuration:
      requested.showDuration ??
      offered.showDuration ??
      BASE_DEFAULTS.showDuration,
    smartPageBreaks:
      requested.smartPageBreaks ??
      offered.smartPageBreaks ??
      BASE_DEFAULTS.smartPageBreaks,
    font: RESUME_FONTS.includes(font) ? font : BASE_DEFAULTS.font,
    sectionOrder: completeOrder(requested.sectionOrder ?? []),
    language: RESUME_LANGUAGES.includes(language)
      ? language
      : BASE_DEFAULTS.language,
  };
}
