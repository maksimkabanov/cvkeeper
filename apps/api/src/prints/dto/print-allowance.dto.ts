import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** How many PDFs the user may still get. */
export class PrintAllowanceDto {
  @ApiProperty({ description: 'PDFs the user may get in a period' })
  limit: number;

  @ApiProperty({ description: 'Length of the period in days' })
  days: number;

  @ApiProperty({ description: 'PDFs the user may still get now' })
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
    description: 'When the next PDF may be printed, if none may be now',
  })
  availableAt?: Date;
}
