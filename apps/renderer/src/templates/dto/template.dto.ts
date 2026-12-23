import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ResumeLanguage } from '../../render/labels';
import { TAG_STYLES, type TagStyle } from '../../render/settings';

/** Settings a template offers; a missing one does not apply to it. */
export class TemplateSettingsDto {
  @ApiPropertyOptional({ enum: TAG_STYLES })
  tagStyle?: TagStyle;

  @ApiPropertyOptional({ example: '#1f2937' })
  accentColor?: string;

  @ApiPropertyOptional()
  showPhoto?: boolean;

  @ApiPropertyOptional({ description: 'Default of showing skill levels' })
  showSkillLevel?: boolean;

  @ApiPropertyOptional({ description: 'Default of showing durations' })
  showDuration?: boolean;

  @ApiPropertyOptional({ description: 'Default of smart page breaks' })
  smartPageBreaks?: boolean;
}

export class TemplateLocaleDto {
  @ApiProperty({ example: 'Classic' })
  name: string;

  @ApiProperty()
  description: string;
}

/** Name and description of a template in every resume language. */
export class TemplateLocalesDto implements Record<
  ResumeLanguage,
  TemplateLocaleDto
> {
  @ApiProperty({ type: () => TemplateLocaleDto })
  en: TemplateLocaleDto;

  @ApiProperty({ type: () => TemplateLocaleDto })
  es: TemplateLocaleDto;

  @ApiProperty({ type: () => TemplateLocaleDto })
  fr: TemplateLocaleDto;

  @ApiProperty({ type: () => TemplateLocaleDto })
  pt: TemplateLocaleDto;

  @ApiProperty({ type: () => TemplateLocaleDto })
  ru: TemplateLocaleDto;
}

export class TemplateDto {
  @ApiProperty({ example: 'classic' })
  id: string;

  @ApiProperty({
    type: () => TemplateLocalesDto,
    description: 'Name and description per language',
  })
  locales: TemplateLocalesDto;

  @ApiProperty({
    type: () => TemplateSettingsDto,
    description: 'Settings the template offers, each with its default',
  })
  settings: TemplateSettingsDto;
}
