import {
  ForbiddenException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { CompanyLimits, IndividualLimits } from './plans';

const METRICS = [
  'profiles',
  'links',
  'parses',
  'parseAttempts',
  'aiActions',
  'aiAttempts',
  'prints',
  'sharedPrints',
  'employees',
  'managers',
  'offers',
  'names',
] as const satisfies (keyof CompanyLimits | keyof IndividualLimits)[];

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

  @ApiPropertyOptional({
    description:
      'To an employee: what is used up is of the company, not their own share',
  })
  ofCompany?: boolean;
}

export class LimitReachedException extends ForbiddenException {
  constructor(
    metric: LimitReachedDto['metric'],
    limit: number,
    availableAt?: Date,
    ofCompany = false,
  ) {
    const body: LimitReachedDto = {
      statusCode: HttpStatus.FORBIDDEN,
      message: `The limit of the account is reached: ${metric}, ${limit}`,
      code: 'LIMIT_REACHED',
      metric,
      limit,
      ...(availableAt && { availableAt: availableAt.toISOString() }),
      ...(ofCompany && { ofCompany }),
    };
    super(body);
  }
}

/** Body of the 503 when the whole service has asked the model often enough for a day. */
export class ServiceLimitReachedDto {
  @ApiProperty({ example: HttpStatus.SERVICE_UNAVAILABLE })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['SERVICE_LIMIT_REACHED'] })
  code: 'SERVICE_LIMIT_REACHED';

  @ApiProperty({
    format: 'date-time',
    description: 'When the next request is taken',
  })
  availableAt: string;
}

export class ServiceLimitReachedException extends ServiceUnavailableException {
  constructor(availableAt: Date) {
    const body: ServiceLimitReachedDto = {
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      message: 'The service has done all it may today',
      code: 'SERVICE_LIMIT_REACHED',
      availableAt: availableAt.toISOString(),
    };
    super(body);
  }
}
