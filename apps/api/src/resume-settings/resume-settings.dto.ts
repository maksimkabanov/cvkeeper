import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  Matches,
  ValidateNested,
} from 'class-validator';

/** Id of a built-in template: its folder name in the renderer. */
export const TEMPLATE_ID = /^[a-z0-9-]{1,64}$/;

/*
 * The same settings and rules as `RenderSettingsDto` of the renderer
 * (apps/renderer/src/render/settings.ts), which reads them back when the
 * resume is shown: change both together.
 */
export const TAG_STYLES = ['plain', 'pill'] as const;
export type TagStyle = (typeof TAG_STYLES)[number];

export const SKILL_LEVEL_STYLES = ['words', 'dots'] as const;
export type SkillLevelStyle = (typeof SKILL_LEVEL_STYLES)[number];

export const RESUME_FONTS = ['arial', 'times', 'roboto', 'inter'] as const;
export type ResumeFont = (typeof RESUME_FONTS)[number];

export const RESUME_LANGUAGES = ['en', 'es', 'ru'] as const;
export type ResumeLanguage = (typeof RESUME_LANGUAGES)[number];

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

/** `#rrggbb`. */
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * How a resume is rendered. Every field is optional: one left out takes the
 * template's default.
 */
export class ResumeSettingsDto {
  @ApiPropertyOptional({ enum: TAG_STYLES })
  @IsOptional()
  @IsIn(TAG_STYLES)
  tagStyle?: TagStyle;

  @ApiPropertyOptional({ example: '#1f2937', pattern: HEX_COLOR.source })
  @IsOptional()
  @Matches(HEX_COLOR)
  accentColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showPhoto?: boolean;

  @ApiPropertyOptional({
    description: 'Show the level of each skill after its name',
  })
  @IsOptional()
  @IsBoolean()
  showSkillLevel?: boolean;

  @ApiPropertyOptional({
    enum: SKILL_LEVEL_STYLES,
    description:
      'Show the levels of the skills of the person: as words, or as dots, which a parser may not understand. Without it they are not shown',
  })
  @IsOptional()
  @IsIn(SKILL_LEVEL_STYLES)
  skillLevelStyle?: SkillLevelStyle;

  @ApiPropertyOptional({
    description:
      'Show how long each job and separate project lasted after its dates',
  })
  @IsOptional()
  @IsBoolean()
  showDuration?: boolean;

  @ApiPropertyOptional({
    default: true,
    description:
      'Keep paragraphs, entries and headings together across pages; when off, the content runs on to the next page like plain text',
  })
  @IsOptional()
  @IsBoolean()
  smartPageBreaks?: boolean;

  @ApiPropertyOptional({
    description:
      'Name the company and the person under every page but the first, with its number; by default only when a company stands above the resume',
  })
  @IsOptional()
  @IsBoolean()
  showFooter?: boolean;

  @ApiPropertyOptional({
    enum: RESUME_FONTS,
    description: 'Font of the whole page',
  })
  @IsOptional()
  @IsIn(RESUME_FONTS)
  font?: ResumeFont;

  @ApiPropertyOptional({
    enum: RESUME_SECTIONS,
    isArray: true,
    description:
      'Sections from top to bottom; those left out follow in the default order',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(RESUME_SECTIONS, { each: true })
  sectionOrder?: ResumeSection[];

  @ApiPropertyOptional({
    enum: RESUME_LANGUAGES,
    description: 'Language of headings, dates and durations',
  })
  @IsOptional()
  @IsIn(RESUME_LANGUAGES)
  language?: ResumeLanguage;
}

/** What a resume looks like: a template and its settings. */
export class ResumeLookDto {
  @ApiProperty({
    example: 'classic',
    pattern: TEMPLATE_ID.source,
    description: 'Id of a template from GET /api/render/templates',
  })
  @Matches(TEMPLATE_ID)
  templateId: string;

  @ApiProperty({ type: () => ResumeSettingsDto })
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings: ResumeSettingsDto;
}
