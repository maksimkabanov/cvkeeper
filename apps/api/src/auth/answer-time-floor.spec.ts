import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { from, lastValueFrom } from 'rxjs';

import {
  ANSWER_TIME_FLOOR_MS,
  AnswerTimeFloorInterceptor,
} from './answer-time-floor';

/** Runs a handler behind the interceptor and records how it settles. */
function run(holdSuccess: boolean, handler: () => Promise<unknown>) {
  const next: CallHandler = { handle: () => from(handler()) };
  const settled = jest.fn();
  lastValueFrom(
    new AnswerTimeFloorInterceptor(holdSuccess).intercept(
      {} as ExecutionContext,
      next,
    ),
  ).then(
    (value) => void settled('answer', value),
    (error: unknown) => void settled('error', error),
  );
  return settled;
}

const after = <T>(ms: number, value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

describe('AnswerTimeFloorInterceptor', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([0, 100, 400])(
    'answers at the floor when the work takes %d ms',
    async (workMs) => {
      const settled = run(true, () => after(workMs, 'ok'));

      await jest.advanceTimersByTimeAsync(ANSWER_TIME_FLOOR_MS - 1);
      expect(settled).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(1);
      expect(settled).toHaveBeenCalledWith('answer', 'ok');
    },
  );

  it.each([true, false])(
    'holds an error and passes it on (holdSuccess: %s)',
    async (holdSuccess) => {
      const error = new Error('Invalid email or password');
      const settled = run(holdSuccess, () => Promise.reject(error));

      await jest.advanceTimersByTimeAsync(ANSWER_TIME_FLOOR_MS - 1);
      expect(settled).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(1);
      expect(settled).toHaveBeenCalledWith('error', error);
    },
  );

  it('passes a success at once when only errors are held', async () => {
    const settled = run(false, () => Promise.resolve('ok'));

    await jest.advanceTimersByTimeAsync(0);
    expect(settled).toHaveBeenCalledWith('answer', 'ok');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('adds nothing to work longer than the floor', async () => {
    const settled = run(true, () => after(ANSWER_TIME_FLOOR_MS + 200, 'ok'));

    await jest.advanceTimersByTimeAsync(ANSWER_TIME_FLOOR_MS + 200);
    expect(settled).toHaveBeenCalledWith('answer', 'ok');
  });
});
