import { HttpStatus } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { JsonResumeDto } from '../../profile-data/dto/json-resume.dto';
import type { ResumeFileProblem } from '../resume-extractor';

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

/** A draft: nothing is stored until the client saves it as a profile. */
export class ImportedResumeDto {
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
    description: 'When the next file may be read, if none may be now',
  })
  availableAt?: Date;
}
