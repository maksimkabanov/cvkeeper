import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  ALIAS_MAX_LENGTH,
  Trimmed,
} from '../../anonymous-resumes/anonymous-resumes.dto';
import { LinkAccess } from '../../generated/client';
import { PageQueryDto } from '../../pagination/pagination';
import { CHOSEN_PROFILES_MAX } from '../../profile-data/dto/chosen-profiles.dto';
import {
  ID_MAX_LENGTH,
  PROFILE_DATA_TITLE_MAX_LENGTH,
} from '../../profile-data/dto/profile-data.dto';
import {
  ResumeSettingsDto,
  TEMPLATE_ID,
} from '../../resume-settings/resume-settings.dto';
import {
  HIDDEN_BY_DEFAULT,
  HIDEABLE_PARTS,
  type HideablePart,
} from '../hidden-parts';

const ACCESS = Object.values(LinkAccess);

/** Of what is typed; what is made of it is cut to ADDRESS_NAME_MAX_LENGTH. */
const LINK_NAME_MAX_LENGTH = 100;

const isGiven = (_object: object, value: unknown) => value !== undefined;

export class CreateResumeLinkDto {
  @ApiProperty({
    description: 'Profile data of the same user the resume shows',
  })
  @IsString()
  @IsNotEmpty()
  profileDataId: string;

  @ApiProperty({
    example: 'classic',
    pattern: TEMPLATE_ID.source,
    description: 'Id of a template from GET /api/render/templates',
  })
  @Matches(TEMPLATE_ID)
  templateId: string;

  @ApiPropertyOptional({ type: () => ResumeSettingsDto })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings?: ResumeSettingsDto;

  @ApiPropertyOptional({ enum: ACCESS, default: LinkAccess.ANYONE })
  @ValidateIf(isGiven)
  @IsIn(ACCESS)
  access?: LinkAccess;

  @ApiPropertyOptional({
    enum: HIDEABLE_PARTS,
    isArray: true,
    default: HIDDEN_BY_DEFAULT,
    description: 'What readers do not get',
  })
  @ValidateIf(isGiven)
  @IsArray()
  @ArrayUnique()
  @IsIn(HIDEABLE_PARTS, { each: true })
  hidden?: HideablePart[];

  @ApiPropertyOptional({
    default: false,
    description:
      'Readers get nothing that names the person. Only for a profile of a company',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  anonymous?: boolean;

  @ApiPropertyOptional({
    maxLength: ALIAS_MAX_LENGTH,
    description:
      'Stands instead of the name in an anonymous resume; the initials when empty',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(ALIAS_MAX_LENGTH)
  alias?: string;

  @ApiPropertyOptional({
    default: false,
    description:
      'Readers get the look saved with the profile; templateId and settings count only while it has none',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  followsProfile?: boolean;
}

export class UpdateResumeLinkDto {
  @ApiPropertyOptional({ example: 'classic', pattern: TEMPLATE_ID.source })
  @ValidateIf(isGiven)
  @Matches(TEMPLATE_ID)
  templateId?: string;

  @ApiPropertyOptional({
    type: () => ResumeSettingsDto,
    description: 'Replaces the stored settings as a whole (no merge)',
  })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings?: ResumeSettingsDto;

  @ApiPropertyOptional({ enum: ACCESS })
  @ValidateIf(isGiven)
  @IsIn(ACCESS)
  access?: LinkAccess;

  @ApiPropertyOptional({
    enum: HIDEABLE_PARTS,
    isArray: true,
    description: 'Replaces the stored list as a whole',
  })
  @ValidateIf(isGiven)
  @IsArray()
  @ArrayUnique()
  @IsIn(HIDEABLE_PARTS, { each: true })
  hidden?: HideablePart[];

  @ApiPropertyOptional({
    enum: HIDEABLE_PARTS,
    isArray: true,
    description: 'Adds these to the hidden parts, whatever they are now',
  })
  @ValidateIf(isGiven)
  @IsArray()
  @ArrayUnique()
  @IsIn(HIDEABLE_PARTS, { each: true })
  hide?: HideablePart[];

  @ApiPropertyOptional({
    enum: HIDEABLE_PARTS,
    isArray: true,
    description: 'Takes these out of the hidden parts, whatever they are now',
  })
  @ValidateIf(isGiven)
  @IsArray()
  @ArrayUnique()
  @IsIn(HIDEABLE_PARTS, { each: true })
  show?: HideablePart[];

  @ApiPropertyOptional({
    description:
      'Readers get nothing that names the person. Only for a profile of a company',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  anonymous?: boolean;

  @ApiPropertyOptional({
    maxLength: ALIAS_MAX_LENGTH,
    description:
      'Stands instead of the name in an anonymous resume; the initials when empty',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(ALIAS_MAX_LENGTH)
  alias?: string;

  @ApiPropertyOptional({
    description:
      'Whether readers get the look saved with the profile. A change of templateId or settings alone makes it false',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  followsProfile?: boolean;

  @ApiPropertyOptional({
    example: 'Backend for a bank',
    maxLength: LINK_NAME_MAX_LENGTH,
    description:
      'Name of the link in its address, in any alphabet: it is written in Latin letters. ' +
      'Empty takes the name away; the address with the code works either way',
  })
  @ValidateIf(isGiven)
  @Trimmed()
  @IsString()
  @MaxLength(LINK_NAME_MAX_LENGTH)
  name?: string;
}

export class ResumeLinksQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    maxLength: PROFILE_DATA_TITLE_MAX_LENGTH,
    description:
      'Only links whose title of the profile or name of the employee has every word of this text, in any order, case ignored',
  })
  @IsOptional()
  @IsString()
  @MaxLength(PROFILE_DATA_TITLE_MAX_LENGTH)
  q?: string;

  @ApiPropertyOptional({
    maxLength: ID_MAX_LENGTH,
    description: 'Only links to this profile',
  })
  @IsOptional()
  @IsString()
  @MaxLength(ID_MAX_LENGTH)
  profileDataId?: string;
}

export class SharedProfilesQueryDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: CHOSEN_PROFILES_MAX,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(CHOSEN_PROFILES_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  profileIds: string[];
}

/** What a change of a profile that has links means for their readers. */
export class SharedProfileDto {
  @ApiProperty()
  profileDataId: string;

  @ApiProperty({
    description:
      'Readers see it now; false when whoever made its links is stopped from sharing',
  })
  opens: boolean;

  @ApiProperty({
    description: 'Readers also see the look saved with it',
  })
  showsLook: boolean;
}

export class SharedProfilesDto {
  @ApiProperty({
    type: () => [SharedProfileDto],
    description: 'Only those of the given profiles that have links',
  })
  profiles: SharedProfileDto[];
}

/** A link as whoever answers for it sees it. */
export class ResumeLinkDto {
  @ApiProperty()
  id: string;

  @ApiProperty({
    description: 'false for a link another manager of the company made',
  })
  mine: boolean;

  @ApiProperty({
    description:
      'false when whoever made it is stopped from sharing: it opens for nobody',
  })
  opens: boolean;

  @ApiProperty({ description: 'The secret part of the address of the page' })
  code: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'With `name`, the other address of the page: `/r/<handleName>/<name>`',
  })
  handleName: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'null for a link without a name',
  })
  name: string | null;

  @ApiProperty({ enum: ACCESS })
  access: LinkAccess;

  @ApiProperty({ enum: HIDEABLE_PARTS, isArray: true })
  hidden: HideablePart[];

  @ApiProperty()
  anonymous: boolean;

  @ApiProperty({ description: 'Empty when the initials are shown' })
  alias: string;

  @ApiProperty({
    description: 'Readers get the look saved with the profile',
  })
  followsProfile: boolean;

  @ApiProperty({ example: 'classic', description: 'As readers get it now' })
  templateId: string;

  @ApiProperty({ type: () => ResumeSettingsDto })
  settings: ResumeSettingsDto;

  @ApiProperty()
  profileDataId: string;

  @ApiProperty({ description: 'Title the profile has now' })
  profileDataTitle: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Whose resume it is, in a company; null when nobody is chosen',
  })
  employeeName: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;
}

/** Why a link did not get the name. */
export class LinkNameTakenDto {
  @ApiProperty({ enum: ['LINK_NAME_TAKEN'] })
  code: 'LINK_NAME_TAKEN';
}

export class ResumeLinkPageDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'maksim-kabanov',
    description:
      'What the addresses of named links start with; null for who makes no links',
  })
  handleName: string | null;

  @ApiProperty({ type: () => [ResumeLinkDto] })
  items: ResumeLinkDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last page',
  })
  nextCursor: string | null;

  @ApiProperty({
    description:
      'Whether the user is stopped from sharing: the links they made open for nobody',
  })
  blocked: boolean;
}

export class SharedResumeQueryDto {
  @ApiProperty({
    format: 'uuid',
    description:
      'A random id the browser tab makes up and sends with every request for ' +
      'the page, also after a reload: it holds the place of the reader',
  })
  @IsUUID()
  ticket: string;
}

/** The page, or how long it still takes: one of the two. */
export class SharedResumeDto {
  @ApiPropertyOptional({
    description:
      'The HTML document. Show it only in a sandboxed iframe without `allow-same-origin`',
  })
  html?: string;

  @ApiPropertyOptional({
    description:
      'The page is not made yet: about how many seconds are left. Ask again ' +
      'at once with the same ticket; the place is lost 15 seconds later',
  })
  waitSeconds?: number;
}

/** What the preview of a link says of the resume, in short. */
export class SharedResumePreviewDto {
  @ApiProperty({ description: 'Name of the person; may be empty' })
  name: string;

  @ApiProperty({ description: 'What they do; may be empty' })
  label: string;

  @ApiProperty({
    description: 'Start of the summary, else the skills; may be empty',
  })
  about: string;

  @ApiProperty({
    description:
      'Address of the picture on this site; it changes with the resume',
  })
  card: string;
}

/** The PDF of a shared resume can be downloaded, or how long it still takes. */
export class SharedPdfDto {
  @ApiProperty()
  ready: boolean;

  @ApiPropertyOptional({
    description:
      'It is not made yet: about how many seconds are left. Ask again at once',
  })
  waitSeconds?: number;
}

/** Body of the 403 for a PDF: its owner changed the resume too often today. */
export class SharedPdfLimitDto {
  @ApiProperty({ example: 403 })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['PDF_LIMIT_REACHED'] })
  code: 'PDF_LIMIT_REACHED';
}
