import { JobType, JobStatus, PickCover } from '../client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Job {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ enum: JobType, enumName: 'JobType' })
  type: JobType;

  @ApiProperty({ enum: JobStatus, enumName: 'JobStatus' })
  status: JobStatus = JobStatus.QUEUED;

  @ApiProperty({ type: String })
  fileName: string;

  @ApiPropertyOptional({ type: Buffer })
  file?: Buffer;

  @ApiPropertyOptional({ type: Object })
  input?: object;

  @ApiPropertyOptional({ type: Object })
  result?: object;

  @ApiPropertyOptional({ type: Buffer })
  pdf?: Buffer;

  @ApiPropertyOptional({ type: String })
  problem?: string;

  @ApiProperty({ type: Date })
  usePeriodStart: Date;

  @ApiPropertyOptional({ type: String })
  limitsId?: string;

  @ApiPropertyOptional({ type: String })
  shareOfId?: string;

  @ApiProperty({ type: Number })
  attempts: number;

  @ApiPropertyOptional({ type: Date })
  lockedUntil?: Date;

  @ApiPropertyOptional({ type: Date })
  keptUntil?: Date;

  @ApiPropertyOptional({ type: String })
  linkId?: string;

  @ApiPropertyOptional({ type: String })
  offerPersonId?: string;

  @ApiPropertyOptional({ type: String })
  page?: string;

  @ApiPropertyOptional({ type: String })
  contentHash?: string;

  @ApiPropertyOptional({ type: String })
  profileDataId?: string;

  @ApiPropertyOptional({ type: String })
  tailoringId?: string;

  @ApiPropertyOptional({ type: String })
  pickId?: string;

  @ApiPropertyOptional({ enum: PickCover, enumName: 'PickCover' })
  cover?: PickCover;

  @ApiPropertyOptional({ type: String })
  vacancyId?: string;

  @ApiProperty({ type: String })
  createdById: string;

  @ApiPropertyOptional({ type: String })
  organizationId?: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiPropertyOptional({ type: Date })
  startedAt?: Date;

  @ApiPropertyOptional({ type: Date })
  finishedAt?: Date;

  @ApiPropertyOptional({ type: Date })
  usedAt?: Date;

  @ApiPropertyOptional({ type: Date })
  seenAt?: Date;
}
