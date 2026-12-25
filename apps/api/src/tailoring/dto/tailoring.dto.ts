import { HttpStatus } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { LimitReachedDto } from '../../entitlements/limit-reached';
import { JobStatus } from '../../generated/client';
import { JSON_RESUME_LIMITS } from '../../profile-data/dto/json-resume.dto';
import {
  RESUME_LANGUAGES,
  type ResumeLanguage,
} from '../../resume-settings/resume-settings.dto';
import type {
  Edit,
  Requirement,
  TailoringProblem,
  Vacancy,
} from '../resume-tailor';
import type { WordedAnswer } from '../wording';

export const VACANCY_MAX_LENGTH = 20_000;
export const WISHES_MAX_LENGTH = 1_000;
/** Requirements one request may answer. */
export const ANSWERS_MAX = 20;

const PROBLEMS = [
  'NOT_A_VACANCY',
  'TOO_LONG',
  'REFUSED',
  'FAILED',
] as const satisfies (TailoringProblem | 'FAILED')[];

export class CreateTailoringDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  profileId: string;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of the profile as the client shows it: one saved since then gets 409',
  })
  @IsString()
  @IsISO8601({ strict: true })
  // ISO 8601 has forms `Date` cannot read, such as 2026-W01
  @Matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/, {
    message: 'updatedAt must be a time in UTC as the api returns it',
  })
  updatedAt: string;

  @ApiProperty({
    maxLength: VACANCY_MAX_LENGTH,
    description: 'The whole text of the vacancy',
  })
  @IsString()
  @Matches(/\S/, { message: 'vacancy must not be blank' })
  @MaxLength(VACANCY_MAX_LENGTH)
  vacancy: string;

  @ApiProperty({
    maxLength: WISHES_MAX_LENGTH,
    description: 'What to stress, the tone, the length; may be empty',
  })
  @IsString()
  @MaxLength(WISHES_MAX_LENGTH)
  wishes: string;

  @ApiProperty({
    enum: RESUME_LANGUAGES,
    description: 'The language of the interface, for the reasons and the notes',
  })
  @IsIn(RESUME_LANGUAGES)
  language: ResumeLanguage;
}

export class TailoringQueryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  profileId: string;
}

export class TailoringJobDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: JobStatus })
  status: JobStatus;

  @ApiPropertyOptional({
    description: 'About how long until the edits are there, until they are',
  })
  secondsLeft?: number;

  @ApiPropertyOptional({
    enum: PROBLEMS,
    description: 'Why there are no edits; FAILED when the text is not to blame',
  })
  problem?: (typeof PROBLEMS)[number];
}

export class TailoringStatusDto {
  @ApiProperty({ description: 'False when tailoring is switched off' })
  enabled: boolean;

  @ApiProperty({ description: 'Uses the user has in a period' })
  limit: number;

  @ApiProperty({ description: 'Length of the period in days' })
  days: number;

  @ApiProperty({ description: 'Uses the user still has now' })
  remaining: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description:
      'When the whole limit is available again, if any of it is used',
  })
  renewsAt?: Date;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'When the next use is possible, if none is now',
  })
  availableAt?: Date;

  @ApiPropertyOptional({
    type: () => LimitReachedDto,
    description: 'The limit that would refuse a vacancy now, if one would',
  })
  refusal?: LimitReachedDto;

  @ApiPropertyOptional({
    type: () => TailoringJobDto,
    description: 'The last request for this profile, until it is dismissed',
  })
  job?: TailoringJobDto;
}

export class RequirementDto implements Requirement {
  @ApiProperty()
  id: string;

  @ApiProperty()
  text: string;

  @ApiProperty({ enum: ['MUST', 'NICE'] })
  kind: Requirement['kind'];

  @ApiProperty({
    enum: ['SHOWN', 'HIDDEN', 'MISSING'],
    description: 'HIDDEN: the profile has it where a reader would not notice',
  })
  status: Requirement['status'];

  @ApiProperty({
    type: [String],
    description: 'JSON Pointers into the document of the profile',
  })
  evidence: string[];
}

export class VacancyDto implements Vacancy {
  @ApiProperty()
  title: string;

  @ApiProperty({ description: 'Empty when the vacancy does not name it' })
  company: string;

  @ApiProperty({ description: 'ISO 639-1 code of the language it is in' })
  language: string;

  @ApiProperty({ type: () => RequirementDto, isArray: true })
  requirements: RequirementDto[];
}

export class TailoringEditDto implements Edit {
  @ApiProperty({ enum: ['REPLACE', 'ADD_KEYWORD'] })
  kind: Edit['kind'];

  @ApiProperty({
    description:
      'A JSON Pointer: the text to replace, or the list that gets the keyword (it may not exist yet)',
    example: '/work/0/highlights/2',
  })
  path: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The text it replaces; null for a keyword',
  })
  before: string | null;

  @ApiProperty({ description: 'The new text, or the keyword' })
  text: string;

  @ApiProperty({ type: [String] })
  requirementIds: string[];

  @ApiProperty({
    type: [String],
    description: 'Where the profile says it: JSON Pointers, at least one',
  })
  evidence: string[];

  @ApiProperty()
  reason: string;
}

export class OwnAnswerDto {
  @ApiProperty({ description: 'A requirement that is `MISSING`' })
  @IsString()
  @MaxLength(50)
  requirementId: string;

  @ApiProperty({
    description: 'The job or project it was done at: a JSON Pointer',
    example: '/work/0',
  })
  @Matches(/^\/(work|projects)\/\d{1,3}$/)
  path: string;

  @ApiProperty({ maxLength: JSON_RESUME_LIMITS.highlight })
  @IsString()
  @Matches(/\S/, { message: 'text must not be blank' })
  @MaxLength(JSON_RESUME_LIMITS.highlight)
  text: string;
}

export class WordAnswersDto {
  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of the profile as the client shows it: one saved since then gets 409',
  })
  @IsString()
  @IsISO8601({ strict: true })
  // ISO 8601 has forms `Date` cannot read, such as 2026-W01
  @Matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/, {
    message: 'updatedAt must be a time in UTC as the api returns it',
  })
  updatedAt: string;

  @ApiProperty({
    type: () => OwnAnswerDto,
    isArray: true,
    minItems: 1,
    maxItems: ANSWERS_MAX,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(ANSWERS_MAX)
  @ArrayUnique(({ requirementId }: OwnAnswerDto) => requirementId)
  @ValidateNested({ each: true })
  @Type(() => OwnAnswerDto)
  answers: OwnAnswerDto[];
}

export class WordedAnswerDto implements WordedAnswer {
  @ApiProperty()
  requirementId: string;

  @ApiProperty({ description: 'The job or project it is for' })
  path: string;

  @ApiProperty({ description: 'A new item of its highlights' })
  text: string;
}

export class TailoringWordingDto {
  @ApiProperty({
    enum: JobStatus,
    description: 'After FAILED it may be asked for again',
  })
  status: JobStatus;

  @ApiPropertyOptional({
    description: 'About how long until the texts are there, until they are',
  })
  secondsLeft?: number;

  @ApiProperty({
    type: () => WordedAnswerDto,
    isArray: true,
    description: 'Without the answers that could not be worded',
  })
  texts: WordedAnswerDto[];

  @ApiPropertyOptional({
    format: 'date-time',
    description: '`updatedAt` of the profile the paths are of',
  })
  profileUpdatedAt?: string;
}

/** Suggestions only: the client applies what the user accepts and saves it. */
export class TailoringDto {
  @ApiProperty({
    format: 'date-time',
    description: '`updatedAt` of the profile the edits were made for',
  })
  profileUpdatedAt: string;

  @ApiProperty({ type: () => VacancyDto })
  vacancy: VacancyDto;

  @ApiProperty({ type: () => TailoringEditDto, isArray: true })
  edits: TailoringEditDto[];

  @ApiProperty({
    type: [String],
    description: 'Wishes that could not be followed, and why',
  })
  notes: string[];

  @ApiPropertyOptional({
    type: () => TailoringWordingDto,
    description:
      'What the model made of the answers of the user, once they asked for it',
  })
  wording?: TailoringWordingDto;
}

/** Body of the 409. */
export class TailoringConflictDto {
  @ApiProperty({ example: HttpStatus.CONFLICT })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({
    enum: ['PROFILE_CHANGED', 'TAILORING_RUNNING', 'ANSWERS_WORDED'],
  })
  code: 'PROFILE_CHANGED' | 'TAILORING_RUNNING' | 'ANSWERS_WORDED';
}
