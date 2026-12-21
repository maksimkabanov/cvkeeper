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
    description: 'Place in the queue from 1, while the print waits',
  })
  position?: number;

  @ApiPropertyOptional({
    enum: PROBLEMS,
    description:
      'Why there is no PDF: REFUSED when the renderer does not take the request, so trying again does not help',
  })
  problem?: PrintProblem;
}
