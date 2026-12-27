import {
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

const METRICS = [
  'emailCodes',
  'emailChanges',
  'feedback',
  'invitations',
] as const;

/**
 * Body of the 429 for a limit of the account, so clients can name it. The
 * same shape as `LIMIT_REACHED` of `api`, but 429: here a 403 means a wrong
 * password.
 */
export class LimitReachedDto {
  @ApiProperty({ example: HttpStatus.TOO_MANY_REQUESTS })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['LIMIT_REACHED'] })
  code: 'LIMIT_REACHED';

  @ApiProperty({
    enum: METRICS,
    description:
      'emailCodes: codes of one purpose a day; emailChanges: email changes in 30 days; feedback: messages to us a day; invitations: those a company sends, or one address gets, a day',
  })
  metric: (typeof METRICS)[number];

  @ApiProperty({ example: 1 })
  limit: number;

  @ApiProperty({
    format: 'date-time',
    description: 'When the limit allows the next use',
  })
  availableAt: string;
}

export class LimitReachedException extends HttpException {
  constructor(
    metric: LimitReachedDto['metric'],
    limit: number,
    availableAt: Date,
  ) {
    const body: LimitReachedDto = {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      message: `The limit of the account is reached: ${metric}, ${limit}`,
      code: 'LIMIT_REACHED',
      metric,
      limit,
      availableAt: availableAt.toISOString(),
    };
    super(body, HttpStatus.TOO_MANY_REQUESTS);
  }
}

/**
 * Body of the 503 when the service has done all it may of something in a day,
 * such as sending email codes (the mail plan's limit). The same for every email: it reveals no
 * account.
 */
export class ServiceLimitReachedDto {
  @ApiProperty({ example: HttpStatus.SERVICE_UNAVAILABLE })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['SERVICE_LIMIT_REACHED'] })
  code: 'SERVICE_LIMIT_REACHED';

  @ApiProperty({
    format: 'date-time',
    description: 'When it goes on',
  })
  availableAt: string;
}

export class ServiceLimitReachedException extends ServiceUnavailableException {
  constructor(availableAt: Date, what = 'sent all the email codes') {
    const body: ServiceLimitReachedDto = {
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      message: `The service has ${what} it may today`,
      code: 'SERVICE_LIMIT_REACHED',
      availableAt: availableAt.toISOString(),
    };
    super(body);
  }
}
