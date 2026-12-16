import { HttpException, HttpStatus } from '@nestjs/common';

/** A user over a limit of their own; the answer says when to try again. */
export class TooManyPrintsException extends HttpException {
  constructor(
    message: string,
    /** Sent as the `Retry-After` header. */
    readonly retryAfterSeconds: number,
  ) {
    super(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message,
        error: 'Too Many Requests',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
