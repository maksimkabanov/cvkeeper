import { ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { TooManyPrintsException } from './too-many-prints';

/** When a user with a full queue may try again: a few prints fit in it. */
const RETRY_AFTER_SECONDS = 15;

type Waiting = { userId: string; start: () => void };

export type Limits = {
  /** Jobs that run at once. */
  active: number;
  /** Jobs that may wait for a turn, of all users together. */
  waiting: number;
  /** Jobs of one user that may wait; only one of them runs at a time. */
  waitingPerUser: number;
};

/**
 * Shares the places among users: a user has at most one running job, and a
 * free place goes to the longest waiting job of a user who has none. A job
 * over a limit is refused at once (429 over the user's own, 503 when the
 * queue is full), so a burst of prints cannot pile up behind Chromium.
 */
export class Limiter {
  /** Users with a running job, so its size is the number of running jobs. */
  private readonly running = new Set<string>();
  private readonly queue: Waiting[] = [];

  constructor(private readonly limits: Limits) {}

  async run<T>(userId: string, job: () => Promise<T>): Promise<T> {
    if (this.mayStart(userId)) {
      this.running.add(userId);
    } else {
      await this.waitForTurn(userId);
    }
    try {
      return await job();
    } finally {
      this.running.delete(userId);
      this.startNext();
    }
  }

  private mayStart(userId: string): boolean {
    return this.running.size < this.limits.active && !this.running.has(userId);
  }

  private waitForTurn(userId: string): Promise<void> {
    const own = this.queue.filter((job) => job.userId === userId).length;
    if (own >= this.limits.waitingPerUser) {
      throw new TooManyPrintsException(
        'Your other documents are still being printed, try again shortly',
        RETRY_AFTER_SECONDS,
      );
    }
    if (this.queue.length >= this.limits.waiting) {
      const error = new ServiceUnavailableException(
        'Too many documents are being printed, try again shortly',
      );
      // A 503 is not reported by itself, but nobody should be turned away
      reportError(error, { operation: 'print' });
      throw error;
    }
    return new Promise((start) => this.queue.push({ userId, start }));
  }

  /** A finished job frees one place, and may free its user for another. */
  private startNext() {
    const index = this.queue.findIndex((job) => this.mayStart(job.userId));
    if (index < 0) return;
    const [next] = this.queue.splice(index, 1);
    // Taken here, not when the job resumes: nobody can slip in between.
    this.running.add(next.userId);
    next.start();
  }
}
