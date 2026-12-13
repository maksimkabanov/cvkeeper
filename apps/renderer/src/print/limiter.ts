import { ServiceUnavailableException } from '@nestjs/common';

/**
 * Runs at most `active` jobs at once and lets at most `waiting` more wait
 * for a turn; a job beyond that is refused at once with a 503, so a burst of
 * prints cannot pile up behind Chromium without end.
 */
export class Limiter {
  private running = 0;
  private readonly queue: (() => void)[] = [];

  constructor(
    private readonly active: number,
    private readonly waiting: number,
  ) {}

  async run<T>(job: () => Promise<T>): Promise<T> {
    if (this.running >= this.active) {
      if (this.queue.length >= this.waiting) {
        throw new ServiceUnavailableException(
          'Too many documents are being printed, try again shortly',
        );
      }
      await new Promise<void>((resolve) => this.queue.push(resolve));
    } else {
      this.running += 1;
    }
    try {
      return await job();
    } finally {
      // Hand the slot straight to the next job, or free it.
      const next = this.queue.shift();
      if (next) next();
      else this.running -= 1;
    }
  }
}
