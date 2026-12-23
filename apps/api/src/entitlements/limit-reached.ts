import { ForbiddenException, HttpStatus } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { PlanLimits } from './plans';

const METRICS = [
  'profiles',
  'links',
  'parses',
  'parseAttempts',
  'prints',
  'sharedPrints',
] as const satisfies (keyof PlanLimits)[];

/** Body of the 403 for a limit, so clients can name it. */
export class LimitReachedDto {
  @ApiProperty({ example: HttpStatus.FORBIDDEN })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['LIMIT_REACHED'] })
  code: 'LIMIT_REACHED';

  @ApiProperty({ enum: METRICS })
  metric: (typeof METRICS)[number];

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'When a limit over time allows the next use',
  })
  availableAt?: string;
}

export class LimitReachedException extends ForbiddenException {
  constructor(
    metric: LimitReachedDto['metric'],
    limit: number,
    availableAt?: Date,
  ) {
    const body: LimitReachedDto = {
      statusCode: HttpStatus.FORBIDDEN,
      message: `The limit of the account is reached: ${metric}, ${limit}`,
      code: 'LIMIT_REACHED',
      metric,
      limit,
      ...(availableAt && { availableAt: availableAt.toISOString() }),
    };
    super(body);
  }
}
