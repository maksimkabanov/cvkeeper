import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { catchError, concatMap, finalize, from, map, Observable } from 'rxjs';

/**
 * Shortest time to answer, from the start of the request. Must stay well
 * above what the routes need for their work (bcrypt and a few queries).
 */
export const ANSWER_TIME_FLOOR_MS = 500;

/**
 * Holds an answer back until `ANSWER_TIME_FLOOR_MS` have passed, so its time
 * does not tell whether an account exists. A fixed floor, not a random delay:
 * random noise averages out over many requests.
 */
@Injectable()
export class AnswerTimeFloorInterceptor implements NestInterceptor {
  constructor(private readonly holdSuccess: boolean) {}

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    // Started before the work, so the moment it fires does not depend on it
    let timer: NodeJS.Timeout | undefined;
    const floor = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, ANSWER_TIME_FLOOR_MS);
    });

    return next.handle().pipe(
      concatMap((answer: unknown) =>
        this.holdSuccess ? from(floor).pipe(map(() => answer)) : [answer],
      ),
      catchError((error: unknown) =>
        from(floor).pipe(
          map(() => {
            throw error;
          }),
        ),
      ),
      finalize(() => clearTimeout(timer)),
    );
  }
}

/** For routes that answer the same whether or not the account exists. */
export const HoldEveryAnswer = () =>
  UseInterceptors(new AnswerTimeFloorInterceptor(true));

/** For routes where a success already proves the account is the caller's. */
export const HoldErrors = () =>
  UseInterceptors(new AnswerTimeFloorInterceptor(false));
