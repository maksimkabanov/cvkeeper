import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength, ValidateIf } from 'class-validator';
import { DraftStatus } from '../generated/client';
import { IsVersion } from '../profile-data/dto/is-version';
import { JsonResumeDto } from '../profile-data/dto/json-resume.dto';
import {
  CreateProfileDataDto,
  UpdateProfileDataDto,
} from '../profile-data/dto/profile-data.dto';

/** Drafts an employee may have at a time, sent or not. */
export const DRAFTS_MAX = 3;
export const COMMENT_MAX_LENGTH = 1000;

export class CreateDraftDto extends PickType(CreateProfileDataDto, [
  'title',
  'project',
  'content',
] as const) {
  @ApiPropertyOptional({
    maxLength: 100,
    description:
      'The profile shared with the user it is a copy of, to show managers what is different',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(100)
  basedOnId?: string;
}

const VERSION = {
  type: 'string',
  format: 'date-time',
  description: '`updatedAt` of the draft that was read. Changed since: 409',
} as const;

export class UpdateDraftDto extends PickType(UpdateProfileDataDto, [
  'title',
  'project',
  'content',
] as const) {
  @ApiProperty(VERSION)
  @IsVersion()
  updatedAt: string;
}

export class SendDraftDto {
  @ApiProperty(VERSION)
  @IsVersion()
  updatedAt: string;
}

const DECISIONS = ['ACCEPTED', 'REJECTED'] as const;

export class DecideDraftDto extends SendDraftDto {
  @ApiProperty({
    enum: DECISIONS,
    description:
      'ACCEPTED makes it a profile of the company, which the employee sees and may propose changes of; REJECTED gives it back to the employee',
  })
  @IsIn(DECISIONS)
  decision: (typeof DECISIONS)[number];

  @ApiPropertyOptional({
    maxLength: COMMENT_MAX_LENGTH,
    description: 'Of a refusal: why, for the employee',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(COMMENT_MAX_LENGTH)
  comment?: string;
}

export class DraftEmployeeDto {
  @ApiProperty() id: string;
  @ApiProperty() fullName: string;
}

export class DraftSummaryDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;
  @ApiProperty() project: string;

  @ApiProperty({ enum: DraftStatus, enumName: 'DraftStatus' })
  status: DraftStatus;

  @ApiProperty({ description: 'Why the company refused it; may be empty' })
  comment: string;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    nullable: true,
    description:
      'While a manager reviews it: the employee cannot change it, at most until then',
  })
  reviewedUntil: Date | null;

  @ApiProperty({ type: () => DraftEmployeeDto })
  employee: DraftEmployeeDto;
}

export class DraftDto extends DraftSummaryDto {
  @ApiProperty({ type: () => JsonResumeDto })
  content: unknown;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The profile it started as a copy of, if it is still there',
  })
  basedOnId: string | null;
}

export class DraftListDto {
  @ApiProperty({
    type: () => [DraftSummaryDto],
    description: 'Newest first: own ones, or for a manager those to decide on',
  })
  items: DraftSummaryDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor: string | null;

  @ApiProperty({ description: 'How many there are on all pages' })
  total: number;

  @ApiProperty({ description: 'How many an employee may have at a time' })
  limit: number;
}

const DRAFT_CONFLICTS = [
  'VERSION_CHANGED',
  'NOT_PENDING',
  'TOO_MANY_DRAFTS',
  'UNDER_REVIEW',
] as const;

export class DraftConflictDto {
  @ApiProperty() statusCode: number;
  @ApiProperty() message: string;

  @ApiProperty({ enum: DRAFT_CONFLICTS })
  code: (typeof DRAFT_CONFLICTS)[number];
}

export class DraftDecidedDto {
  @ApiPropertyOptional({ description: 'The profile made of an accepted one' })
  profileId?: string;
}
