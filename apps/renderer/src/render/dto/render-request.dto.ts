import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { RESUME_FONTS, type ResumeFont } from '../../fonts/fonts';
import { RESUME_LANGUAGES, type ResumeLanguage } from '../labels';
import {
  HEX_COLOR,
  RESUME_SECTIONS,
  SKILL_LEVEL_MAX,
  SKILL_LEVEL_STYLES,
  TAG_STYLES,
  type ResumeSection,
  type SkillLevelStyle,
  type TagStyle,
} from '../settings';

const LOGO = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

export class RenderSettingsDto {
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
    default: 'arial',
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

  @ApiPropertyOptional({ enum: RESUME_LANGUAGES, default: 'en' })
  @IsOptional()
  @IsIn(RESUME_LANGUAGES)
  language?: ResumeLanguage;
}

/** The company that sends the resume, see `brand.hbs`. */
export class BrandDto {
  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    description: 'PNG or JPEG as a `data:` URL; the name is shown without it',
  })
  @IsOptional()
  @Matches(LOGO)
  logo?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;

  @ApiPropertyOptional({ maxLength: 254 })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;
}

/** How well the person knows one skill. */
export class SkillLevelDto {
  @ApiProperty({
    type: [String],
    maxItems: 20,
    description:
      'Every spelling of it, in lower case without spaces, dots, `-` and `_`',
    example: ['react', 'reactjs'],
  })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  names: string[];

  @ApiProperty({ type: 'integer', minimum: 1, maximum: SKILL_LEVEL_MAX })
  @IsInt()
  @Min(1)
  @Max(SKILL_LEVEL_MAX)
  level: number;
}

export class RenderRequestDto {
  @ApiProperty({ example: 'classic' })
  @IsString()
  @MaxLength(64)
  templateId: string;

  @ApiPropertyOptional({ type: () => RenderSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => RenderSettingsDto)
  settings?: RenderSettingsDto;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description:
      'JSON Resume document, saved or not. Read leniently: fields of the wrong type are left out',
  })
  @IsObject()
  data: Record<string, unknown>;

  @ApiPropertyOptional({
    type: () => BrandDto,
    description: 'A company whose logo and contacts stand above the resume',
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BrandDto)
  brand?: BrandDto;

  @ApiPropertyOptional({
    type: [SkillLevelDto],
    maxItems: 500,
    description:
      'Levels of the skills of the person, shown with `skillLevelStyle` after those the resume names',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => SkillLevelDto)
  skillLevels?: SkillLevelDto[];
}

/** The body of a preview: that of a print, and what only a screen needs. */
export class PreviewRequestDto extends RenderRequestDto {
  @ApiPropertyOptional({
    default: false,
    description:
      'Mark the elements of the page with the data they show: `data-edit` ' +
      'holds the path of an entry or a list item (`work[0]`, ' +
      '`work[0].highlights[2]`), `data-edit-fields` the fields of it the ' +
      'element shows, separated by spaces. The page looks the same',
  })
  @IsOptional()
  @IsBoolean()
  editable?: boolean;
}
