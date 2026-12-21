import { ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

export type Limits = {
  /** Jobs that run at once. */
  active: number;
  /** Jobs that may wait for a turn. */
  waiting: number;
};

/**
 * Protects Chromium's memory: a job over the limits waits, and one more than
 * may wait is refused at once (503). Whose turn it is among the users is
 * decided by the queue of `api`; here jobs run in the order they come.
 */
export class Limiter {
  private running = 0;
  private readonly queue: (() => void)[] = [];

  constructor(private readonly limits: Limits) {}

  async run<T>(job: () => Promise<T>): Promise<T> {
    if (this.running < this.limits.active) this.running += 1;
    else await this.waitForTurn();
    try {
      return await job();
    } finally {
      // The place goes straight to the next job, so nobody slips in between
      const next = this.queue.shift();
      if (next) next();
      else this.running -= 1;
    }
  }

  private waitForTurn(): Promise<void> {
    if (this.queue.length >= this.limits.waiting) {
      const error = new ServiceUnavailableException(
        'Too many documents are being printed, try again shortly',
      );
      // A 503 is not reported by itself, but nobody should be turned away
      reportError(error, { operation: 'print' });
      throw error;
    }
    return new Promise((start) => this.queue.push(start));
  }
}
