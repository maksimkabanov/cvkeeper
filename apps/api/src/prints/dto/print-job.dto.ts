import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { JobStatus } from '../../generated/client';

const PROBLEMS = ['REFUSED', 'FAILED'] as const;
export type PrintProblem = (typeof PROBLEMS)[number];

/** A print in the queue. */
export class PrintJobDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: JobStatus })
  status: JobStatus;

  @ApiPropertyOptional({
    description: 'About how long until the PDF is there, until it is',
  })
  secondsLeft?: number;

  @ApiPropertyOptional({
    enum: PROBLEMS,
    description:
      'Why there is no PDF: REFUSED when the renderer does not take the request, so trying again does not help',
  })
  problem?: PrintProblem;
}
