import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsObject, ValidateNested } from 'class-validator';
import { RevisionStatus } from '../generated/client';
import { IsVersion } from '../profile-data/dto/is-version';
import { JsonResumeDto } from '../profile-data/dto/json-resume.dto';

export class ProposeRevisionDto {
  @ApiProperty({
    description:
      'The whole JSON Resume document as the employee wants it. Replaces their revision that waits for a decision',
    type: () => JsonResumeDto,
  })
  @IsObject()
  @ValidateNested()
  @Type(() => JsonResumeDto)
  content: JsonResumeDto;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of what the edit started from: of the revision that waits for a decision, or of the record when none does. Changed since then: 409',
  })
  @IsVersion()
  updatedAt: string;
}

const DECISIONS = [RevisionStatus.ACCEPTED, RevisionStatus.REJECTED] as const;

export class DecideRevisionDto {
  @ApiProperty({
    enum: DECISIONS,
    description:
      'ACCEPTED puts the whole document of the employee into the record, REJECTED leaves the record as it is',
  })
  @IsIn(DECISIONS)
  decision: (typeof DECISIONS)[number];

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description: '`updatedAt` of the revision that was read',
  })
  @IsVersion()
  revisionUpdatedAt: string;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of the record it was compared with. A refusal does not look at it',
  })
  @IsVersion()
  profileUpdatedAt: string;
}

export class RevisionDto {
  @ApiProperty({ enum: RevisionStatus, enumName: 'RevisionStatus' })
  status: RevisionStatus;

  @ApiProperty({
    type: () => JsonResumeDto,
    nullable: true,
    description: 'The document of the employee; null once accepted',
  })
  content: unknown;

  @ApiProperty({
    type: () => JsonResumeDto,
    nullable: true,
    description:
      'The document of the record the employee started from; null after the decision',
  })
  base: unknown;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of that record: another one now means that the company has changed it since',
  })
  baseUpdatedAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time', nullable: true })
  decidedAt: Date | null;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    nullable: true,
    description:
      'While a manager reviews it: the employee cannot change it, at most until then',
  })
  reviewedUntil: Date | null;
}

export class RevisionAnswerDto {
  @ApiProperty({
    type: () => RevisionDto,
    nullable: true,
    description: 'Null when there is none for this user',
  })
  revision: RevisionDto | null;
}
