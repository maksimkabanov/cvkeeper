import { ForbiddenException, HttpStatus } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Profiles a personal organization may have. The same for everyone until
 * plans replace it (item 2 of docs/roadmap.md); companies have no limit yet.
 */
export const PERSONAL_PROFILE_LIMIT = 10;

/** Body of the 403 for a limit, so clients can name it. */
export class LimitReachedDto {
  @ApiProperty({ example: HttpStatus.FORBIDDEN })
  statusCode: number;

  @ApiProperty()
  message: string;

  @ApiProperty({ enum: ['LIMIT_REACHED'] })
  code: 'LIMIT_REACHED';

  @ApiProperty({ enum: ['profiles'] })
  metric: 'profiles';

  @ApiProperty({ example: PERSONAL_PROFILE_LIMIT })
  limit: number;
}

export class ProfileLimitException extends ForbiddenException {
  constructor() {
    const body: LimitReachedDto = {
      statusCode: HttpStatus.FORBIDDEN,
      message: `An account can have at most ${PERSONAL_PROFILE_LIMIT} profiles`,
      code: 'LIMIT_REACHED',
      metric: 'profiles',
      limit: PERSONAL_PROFILE_LIMIT,
    };
    super(body);
  }
}
