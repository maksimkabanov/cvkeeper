import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LimitReachedDto } from '../../entitlements/limit-reached';
import { JobStatus } from '../../generated/client';
import { JsonResumeDto } from '../../profile-data/dto/json-resume.dto';
import type { ParseProblem, ResumeFileProblem } from '../resume-extractor';

const PROBLEMS = [
  'NOT_A_PDF',
  'UNREADABLE',
  'TOO_LONG',
  'NOT_A_RESUME',
] as const satisfies ResumeFileProblem[];

export class ResumeFileDto {
  @ApiProperty({ type: 'string', format: 'binary', description: 'One PDF' })
  file: Blob;
}

/** The user's reading: there is at most one at a time. */
export class ParseJobDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: JobStatus })
  status: JobStatus;

  @ApiProperty({ description: 'Name of the uploaded file' })
  fileName: string;

  @ApiPropertyOptional({
    description: 'About how long until the file is read, until it is',
  })
  secondsLeft?: number;

  @ApiPropertyOptional({
    enum: [...PROBLEMS, 'FAILED'] satisfies ParseProblem[],
    description: 'Why the reading failed; FAILED when the file is not to blame',
  })
  problem?: ParseProblem;
}

/** A draft: it becomes a profile only when the client saves it as one. */
export class ImportedResumeDto {
  @ApiProperty({ description: 'Name of the uploaded file' })
  fileName: string;

  @ApiProperty({
    type: () => JsonResumeDto,
    description:
      'What the file says. Values may break the rules of a profile (a text too long, a wrong link): repair them before saving, as with any imported document',
  })
  content: Record<string, unknown>;
}

/** Body of the 422 for a file that cannot be read. */
export class ResumeFileProblemDto {
  @ApiProperty({ example: HttpStatus.UNPROCESSABLE_ENTITY })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: PROBLEMS })
  code: ResumeFileProblem;
}

/** Body of the 503 when the files of the whole service for a day are read. */
export class ServiceLimitReachedDto {
  @ApiProperty({ example: HttpStatus.SERVICE_UNAVAILABLE })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['SERVICE_LIMIT_REACHED'] })
  code: 'SERVICE_LIMIT_REACHED';

  @ApiProperty({
    format: 'date-time',
    description: 'When files are read again',
  })
  availableAt: string;
}

export class ServiceLimitReachedException extends ServiceUnavailableException {
  constructor(availableAt: Date) {
    const body: ServiceLimitReachedDto = {
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      message: 'The service has read all the files it may today',
      code: 'SERVICE_LIMIT_REACHED',
      availableAt: availableAt.toISOString(),
    };
    super(body);
  }
}

export class ResumeImportStatusDto {
  @ApiProperty({ description: 'False when reading files is switched off' })
  enabled: boolean;

  @ApiProperty({ description: 'Largest file in bytes' })
  maxFileBytes: number;

  @ApiProperty({ description: 'Files the user may read in a period' })
  limit: number;

  @ApiProperty({ description: 'Length of the period in days' })
  days: number;

  @ApiProperty({ description: 'Files the user may still read now' })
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
    description: 'When the next file may be read, if none may be now',
  })
  availableAt?: Date;

  @ApiPropertyOptional({
    type: () => LimitReachedDto,
    description: 'The limit that would refuse a file now, if one would',
  })
  refusal?: LimitReachedDto;

  @ApiPropertyOptional({
    type: () => ParseJobDto,
    description: 'The last reading, until its draft or failure is dismissed',
  })
  job?: ParseJobDto;
}
