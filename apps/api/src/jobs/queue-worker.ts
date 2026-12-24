import {
  BeforeApplicationShutdown,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

/** Finds what `wake` does not tell: retries and jobs of another container. */
const POLL_MS = 2_000;

const CLEAN_UP_MS = 60_000;

/**
 * Runs the jobs of one queue inside the api process. `main.ts` starts it, so
 * tests and the Swagger generation have no work in the background.
 */
export abstract class QueueWorker
  implements OnModuleDestroy, BeforeApplicationShutdown
{
  protected readonly logger = new Logger(this.constructor.name);
  private readonly sleeping = new Set<() => void>();
  /** Requests that wait for the end of a job. */
  private readonly waiting = new Set<() => void>();
  private loops: Promise<void>[] = [];
  private cleaning?: NodeJS.Timeout;
  private stopping = false;

  /** `operation` names the queue in the error reports. */
  protected constructor(
    private readonly operation: string,
    private readonly concurrency: number,
  ) {}

  /** Runs one job. False when none waits. */
  abstract runNext(): Promise<boolean>;

  /** Gives up lost jobs and deletes old ones, once a minute. */
  protected abstract cleanQueue(): Promise<void>;

  /** Whether jobs are taken; the queue is cleaned in any case. */
  protected get enabled(): boolean {
    return true;
  }

  start(): void {
    if (this.cleaning || this.stopping) return;
    this.cleaning = setInterval(() => void this.cleanUp(), CLEAN_UP_MS);
    void this.cleanUp();
    if (!this.enabled) return;
    this.loops = Array.from({ length: this.concurrency }, () => this.loop());
  }

  /** Tells that a job was added, so it does not wait for the next poll. */
  wake(): void {
    for (const wakeUp of [...this.sleeping]) wakeUp();
  }

  /**
   * Ends when a job of any user is over in this process, after `maxMs` at the
   * latest: another container may run the job, so look it up in both cases.
   */
  untilJobEnds(maxMs: number): Promise<void> {
    return pause(this.waiting, maxMs);
  }

  /**
   * On a deploy: takes no more jobs. Does not wait for the running ones, as
   * Nest closes one module after another: the workers of the next modules would
   * take jobs meanwhile, too late to finish them in time.
   */
  onModuleDestroy(): void {
    this.stopping = true;
    clearInterval(this.cleaning);
    this.wake();
  }

  /** Then finishes the running ones. */
  async beforeApplicationShutdown(): Promise<void> {
    await Promise.all(this.loops);
  }

  private async loop(): Promise<void> {
    while (!this.stopping) {
      let worked = false;
      try {
        worked = await this.runNext();
      } catch (error) {
        this.logger.error('The queue failed', error);
        reportError(error, { operation: this.operation });
      }
      if (worked) for (const tell of [...this.waiting]) tell();
      else await this.sleep();
    }
  }

  private sleep(): Promise<void> {
    if (this.stopping) return Promise.resolve();
    return pause(this.sleeping, POLL_MS);
  }

  private async cleanUp(): Promise<void> {
    try {
      await this.cleanQueue();
    } catch (error) {
      this.logger.error('Cleaning the queue failed', error);
      reportError(error, { operation: `clean-${this.operation}` });
    }
  }
}

/** Ends after `ms`, or when somebody calls what it adds to `wakeUps`. */
function pause(wakeUps: Set<() => void>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const wakeUp = () => {
      clearTimeout(timer);
      wakeUps.delete(wakeUp);
      resolve();
    };
    const timer = setTimeout(wakeUp, ms);
    wakeUps.add(wakeUp);
  });
}
