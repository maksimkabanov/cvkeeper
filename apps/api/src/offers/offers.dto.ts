import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  ALIAS_MAX_LENGTH,
  Trimmed,
} from '../anonymous-resumes/anonymous-resumes.dto';
import { LinkAccess, OfferStatus } from '../generated/client';
import {
  ResumeSettingsDto,
  TEMPLATE_ID,
} from '../resume-settings/resume-settings.dto';

const ACCESS = Object.values(LinkAccess);
const STATUSES = Object.values(OfferStatus);

/** Everybody is printed when a reader downloads all. */
export const OFFER_PEOPLE_MAX = 20;
export const OFFER_TITLE_MAX_LENGTH = 200;
export const OFFER_INTRO_MAX_LENGTH = 5000;
export const OFFER_SUMMARY_MAX_LENGTH = 2000;
/** How far away the end of an offer may be. */
export const OFFER_DAYS_MAX = 366;

const isGiven = (_object: object, value: unknown) => value !== undefined;
const isValue = (_object: object, value: unknown) =>
  value !== undefined && value !== null;
const isFilled = (_object: object, value: unknown) =>
  value !== undefined && value !== '';

export class CreateOfferDto {
  @ApiProperty({
    example: 'Backend team for a payment service',
    maxLength: OFFER_TITLE_MAX_LENGTH,
  })
  @Trimmed()
  @IsString()
  @IsNotEmpty()
  @MaxLength(OFFER_TITLE_MAX_LENGTH)
  title: string;

  @ApiPropertyOptional({
    maxLength: 200,
    description: 'Whom it is for: a note of the company, readers never get it',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(200)
  clientName?: string;

  @ApiPropertyOptional({
    maxLength: OFFER_INTRO_MAX_LENGTH,
    description: 'What the reader sees above the people; plain text',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(OFFER_INTRO_MAX_LENGTH)
  intro?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(200)
  contactName?: string;

  @ApiPropertyOptional({ maxLength: 254, description: 'May be empty' })
  @Trimmed()
  @ValidateIf(isFilled)
  @IsEmail()
  @MaxLength(254)
  contactEmail?: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Whether readers see the rates',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  showRates?: boolean;

  @ApiPropertyOptional({ enum: ACCESS, default: LinkAccess.ANYONE })
  @ValidateIf(isGiven)
  @IsIn(ACCESS)
  access?: LinkAccess;

  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description: `When it closes by itself: by default in 30 days, at most ${OFFER_DAYS_MAX} days from now`,
  })
  @ValidateIf(isGiven)
  @IsDateString({ strict: true })
  expiresAt?: string;

  @ApiProperty({
    example: 'classic',
    pattern: TEMPLATE_ID.source,
    description: 'Template of all its resumes, from GET /api/render/templates',
  })
  @Matches(TEMPLATE_ID)
  templateId: string;

  @ApiPropertyOptional({
    type: () => ResumeSettingsDto,
    description: 'A change replaces the stored settings as a whole',
  })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings?: ResumeSettingsDto;
}

export class UpdateOfferDto extends PartialType(CreateOfferDto, {
  // Null would pass as "not given" and reach the database
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    enum: STATUSES,
    description:
      'Readers get an OPEN one until it ends. Opening one whose end has passed gives it 30 more days',
  })
  @ValidateIf(isGiven)
  @IsIn(STATUSES)
  status?: OfferStatus;

  @ApiPropertyOptional({
    type: [String],
    description: 'Ids of all its people in their new order',
  })
  @ValidateIf(isGiven)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(OFFER_PEOPLE_MAX)
  @IsString({ each: true })
  order?: string[];
}

export class AddOfferPeopleDto {
  @ApiProperty({
    type: [String],
    maxItems: OFFER_PEOPLE_MAX,
    description:
      'Profiles of the company. Those in the offer already stay as they are',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @ArrayMaxSize(OFFER_PEOPLE_MAX)
  @IsString({ each: true })
  profileDataIds: string[];
}

export class UpdateOfferPersonDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(200)
  role?: string;

  @ApiPropertyOptional({
    maxLength: OFFER_SUMMARY_MAX_LENGTH,
    description: 'Why this person fits; plain text',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(OFFER_SUMMARY_MAX_LENGTH)
  summary?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: '2027-02-01',
    description: 'The first day they can work',
  })
  @ValidateIf(isValue)
  @Matches(/^[12]\d{3}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  availableFrom?: string | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 1,
    maximum: 100,
    description: 'How much of their time is free, in percent',
  })
  @ValidateIf(isValue)
  @IsInt()
  @Min(1)
  @Max(100)
  allocation?: number | null;

  @ApiPropertyOptional({ maxLength: 60, example: '45 € / h' })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(60)
  rate?: string;

  @ApiPropertyOptional({
    description: 'Readers get nothing that names the person',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  anonymous?: boolean;

  @ApiPropertyOptional({
    maxLength: ALIAS_MAX_LENGTH,
    description:
      'Stands instead of the name of an anonymous person; the initials when empty',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(ALIAS_MAX_LENGTH)
  alias?: string;

  @ApiPropertyOptional({
    enum: [true],
    description: 'Takes the resume from the profile as it is saved now',
  })
  @ValidateIf(isGiven)
  @IsIn([true])
  renewResume?: true;
}

export class OfferPersonDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  profileDataId: string;

  @ApiProperty({ description: 'Title the profile has now' })
  profileDataTitle: string;

  @ApiProperty({ description: 'Name in the resume; may be empty' })
  name: string;

  @ApiProperty()
  role: string;

  @ApiProperty()
  summary: string;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  availableFrom: string | null;

  @ApiProperty({ type: Number, nullable: true })
  allocation: number | null;

  @ApiProperty()
  rate: string;

  @ApiProperty()
  anonymous: boolean;

  @ApiProperty({ description: 'Empty when the initials are shown' })
  alias: string;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description: 'When the resume was taken from the profile',
  })
  contentAt: Date;

  @ApiProperty({
    description: 'The profile was changed since: see `renewResume`',
  })
  profileChanged: boolean;
}

export class OfferSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'The secret part of the address of the page' })
  code: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  clientName: string;

  @ApiProperty({ enum: STATUSES })
  status: OfferStatus;

  @ApiProperty({ type: 'string', format: 'date-time' })
  expiresAt: Date;

  @ApiProperty({
    description:
      'false when an admin stopped whoever made it, or the owner of the company, from sharing: it opens for nobody',
  })
  opens: boolean;

  @ApiProperty({ description: 'How many people it offers' })
  peopleCount: number;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;
}

export class OfferDto extends OfferSummaryDto {
  @ApiProperty()
  intro: string;

  @ApiProperty()
  contactName: string;

  @ApiProperty()
  contactEmail: string;

  @ApiProperty()
  showRates: boolean;

  @ApiProperty({ enum: ACCESS })
  access: LinkAccess;

  @ApiProperty({ example: 'classic' })
  templateId: string;

  @ApiProperty({ type: () => ResumeSettingsDto })
  settings: ResumeSettingsDto;

  @ApiProperty({ type: () => [OfferPersonDto], description: 'In their order' })
  people: OfferPersonDto[];
}

export class OfferPageDto {
  @ApiProperty({ type: () => [OfferSummaryDto] })
  items: OfferSummaryDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last page',
  })
  nextCursor: string | null;

  @ApiProperty({ description: 'How many offers the company may have' })
  limit: number;
}
