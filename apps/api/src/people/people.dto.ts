import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProfileEmployeeDto } from '../profile-data/dto/profile-data.dto';
import { SKILL_LEVEL_MAX } from '../skills/skills.dto';
import { LANGUAGE_LEVELS, type LanguageLevel } from './spoken-languages';

export const SKILLS_MAX = 10;
const SKILL_MAX_LENGTH = 100;
const TEXT_MAX_LENGTH = 200;
/** People in one answer: more are not compared by eye. */
export const PEOPLE_MAX = 50;

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class AskedSkillDto {
  @ApiProperty({ example: 'Go', maxLength: SKILL_MAX_LENGTH })
  @Transform(trimmed)
  @IsString()
  @MaxLength(SKILL_MAX_LENGTH)
  @Matches(/[\p{L}\p{N}]/u, { message: 'name must hold a letter or a digit' })
  name: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description:
      'At least this level; who has none that is approved is in `withoutLevel`',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SKILL_LEVEL_MAX)
  level?: number;
}

export class AskedLanguageDto {
  @ApiProperty({
    example: 'English',
    maxLength: SKILL_MAX_LENGTH,
    description: 'The name of the language in any language of resumes',
  })
  @Transform(trimmed)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SKILL_MAX_LENGTH)
  name: string;

  @ApiPropertyOptional({
    enum: LANGUAGE_LEVELS,
    description:
      'At least this level; a resume whose words name no level is left out',
  })
  @IsOptional()
  @IsIn(LANGUAGE_LEVELS)
  level?: LanguageLevel;
}

/** What is asked for: a profile must fit all of it. */
export class PeopleSearchDto {
  @ApiPropertyOptional({ type: () => [AskedSkillDto], maxItems: SKILLS_MAX })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(SKILLS_MAX)
  @ValidateNested({ each: true })
  @Type(() => AskedSkillDto)
  skills?: AskedSkillDto[];

  @ApiPropertyOptional({
    maxLength: TEXT_MAX_LENGTH,
    description: 'Words of one job title, now or before, in any order',
  })
  @Transform(trimmed)
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({ type: () => AskedLanguageDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AskedLanguageDto)
  language?: AskedLanguageDto;

  @ApiPropertyOptional({
    maxLength: TEXT_MAX_LENGTH,
    description: 'Words that stand anywhere in the resume',
  })
  @Transform(trimmed)
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_MAX_LENGTH)
  text?: string;
}

const ENTRY_SECTIONS = ['work', 'projects'] as const;

/** A job or a project that names a technology. */
export class SkillEntryDto {
  @ApiProperty({ enum: ENTRY_SECTIONS })
  section: (typeof ENTRY_SECTIONS)[number];

  @ApiProperty({ type: String, nullable: true })
  name: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Of a job' })
  position: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Without it the entry does not count',
  })
  startDate: string | null;

  @ApiProperty({ type: String, nullable: true })
  endDate: string | null;
}

export class FoundSkillDto {
  @ApiProperty({ description: 'As it was asked for' })
  name: string;

  @ApiProperty({
    description:
      'Months in the entries, overlapping ones counted once; 0 when only the section of skills names it',
  })
  months: number;

  @ApiProperty({ type: () => [SkillEntryDto] })
  entries: SkillEntryDto[];
}

export class FoundLanguageDto {
  @ApiProperty()
  language: string;

  @ApiProperty({ type: String, nullable: true })
  fluency: string | null;
}

export class FoundProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  project: string;

  @ApiProperty({ type: String, nullable: true, description: 'basics.name' })
  name: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'basics.label' })
  label: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({
    type: () => [FoundSkillDto],
    description: 'In the order they were asked for',
  })
  skills: FoundSkillDto[];

  @ApiProperty({ type: () => FoundLanguageDto, nullable: true })
  language: FoundLanguageDto | null;
}

export class FoundLevelDto {
  @ApiProperty({ description: 'The skill as it was asked for' })
  name: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Set or approved by a manager',
  })
  level: number | null;
}

export class FoundPersonDto {
  @ApiProperty({
    type: () => ProfileEmployeeDto,
    nullable: true,
    description: 'Null for a profile nobody is chosen for',
  })
  employee: ProfileEmployeeDto | null;

  @ApiProperty({
    type: () => [FoundLevelDto],
    description: 'Of the skills, in the order they were asked for',
  })
  levels: FoundLevelDto[];

  @ApiProperty({
    type: () => [FoundProfileDto],
    description: 'Their profiles that fit, the most fitting first',
  })
  profiles: FoundProfileDto[];
}

export class PeopleFoundDto {
  @ApiProperty({
    type: () => [FoundPersonDto],
    maxItems: PEOPLE_MAX,
    description:
      'Those with the most time in the technologies asked for first, then those with the latest profiles',
  })
  items: FoundPersonDto[];

  @ApiProperty({ description: 'How many people fit in all' })
  total: number;

  @ApiProperty({
    type: () => [FoundPersonDto],
    maxItems: PEOPLE_MAX,
    description:
      'Those who fit but for a level nobody has set, in the same order',
  })
  withoutLevel: FoundPersonDto[];

  @ApiProperty({ description: 'How many these are in all' })
  withoutLevelTotal: number;
}
