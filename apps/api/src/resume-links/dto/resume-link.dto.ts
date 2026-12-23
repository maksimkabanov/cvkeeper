import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsIn, ValidateIf } from 'class-validator';
import { LinkAccess } from '../../generated/client';
import { CreateResumeDto, UpdateResumeDto } from '../../resumes/dto/resume.dto';
import { ResumeSettingsDto } from '../../resumes/dto/resume-settings.dto';
import {
  HIDDEN_BY_DEFAULT,
  HIDEABLE_PARTS,
  type HideablePart,
} from '../hidden-parts';

const ACCESS = Object.values(LinkAccess);

const isGiven = (_object: object, value: unknown) => value !== undefined;

export class CreateResumeLinkDto extends PickType(CreateResumeDto, [
  'profileDataId',
  'templateId',
  'settings',
] as const) {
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
}

export class UpdateResumeLinkDto extends PickType(UpdateResumeDto, [
  'templateId',
  'settings',
] as const) {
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
}

/** A link as its owner sees it, without the copy of the profile. */
export class ResumeLinkDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'The secret part of the address of the page' })
  code: string;

  @ApiProperty({ enum: ACCESS })
  access: LinkAccess;

  @ApiProperty({ enum: HIDEABLE_PARTS, isArray: true })
  hidden: HideablePart[];

  @ApiProperty({ example: 'classic' })
  templateId: string;

  @ApiProperty({ type: () => ResumeSettingsDto })
  settings: ResumeSettingsDto;

  @ApiProperty()
  profileDataId: string;

  @ApiProperty({ description: 'Title the profile has now' })
  profileDataTitle: string;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description: 'When the copy that readers see was taken',
  })
  publishedAt: Date;

  @ApiProperty({
    description: 'Whether the profile differs from what readers see',
  })
  outdated: boolean;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;
}

export class ResumeLinkPageDto {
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
      'Whether an admin has stopped the user from sharing: the links open for nobody',
  })
  blocked: boolean;
}

export class SharedResumeDto {
  @ApiProperty({
    description:
      'The HTML document. Show it only in a sandboxed iframe without `allow-same-origin`',
  })
  html: string;
}
