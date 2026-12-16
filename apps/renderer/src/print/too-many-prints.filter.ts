import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { TooManyPrintsException } from './too-many-prints';

/** Nest's own answer has no headers; this one adds `Retry-After`. */
@Catch(TooManyPrintsException)
export class TooManyPrintsFilter implements ExceptionFilter {
  catch(exception: TooManyPrintsException, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(exception.getStatus())
      .set('Retry-After', String(exception.retryAfterSeconds))
      .json(exception.getResponse());
  }
}
