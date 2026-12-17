import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { ATTEMPTS_MAX, ClaimedJob, ParseQueue } from './parse-queue';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';

/** Files read at the same time by this process: each is held in memory. */
export const CONCURRENT_READS = 3;

/** Finds what `wake` does not tell: retries and files of another container. */
const POLL_MS = 2_000;

const CLEAN_UP_MS = 60_000;

/**
 * Reads the files of the queue, inside the api process. `main.ts` starts it, so
 * tests and the Swagger generation have no work in the background.
 */
@Injectable()
export class ParseWorker implements OnModuleDestroy {
  private readonly logger = new Logger(ParseWorker.name);
  private readonly sleeping = new Set<() => void>();
  private loops: Promise<void>[] = [];
  private cleaning?: NodeJS.Timeout;
  private stopping = false;

  constructor(
    private readonly queue: ParseQueue,
    private readonly extractor: ResumeExtractor,
  ) {}

  start(): void {
    if (this.cleaning || this.stopping) return;
    // Also without a model: files may be left from when there was one
    this.cleaning = setInterval(() => void this.cleanUp(), CLEAN_UP_MS);
    void this.cleanUp();
    if (!this.extractor.enabled) return;
    this.loops = Array.from({ length: CONCURRENT_READS }, () => this.loop());
  }

  /** Tells that a file was added, so it does not wait for the next poll. */
  wake(): void {
    for (const wakeUp of [...this.sleeping]) wakeUp();
  }

  /** On a deploy: takes no more files and finishes those being read. */
  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    clearInterval(this.cleaning);
    this.wake();
    await Promise.all(this.loops);
  }

  private async loop(): Promise<void> {
    while (!this.stopping) {
      let worked = false;
      try {
        worked = await this.runNext();
      } catch (error) {
        this.logger.error('The queue of files failed', error);
        reportError(error, { operation: 'parse-queue' });
      }
      if (!worked) await this.sleep();
    }
  }

  private sleep(): Promise<void> {
    if (this.stopping) return Promise.resolve();
    return new Promise((resolve) => {
      const wakeUp = () => {
        clearTimeout(timer);
        this.sleeping.delete(wakeUp);
        resolve();
      };
      const timer = setTimeout(wakeUp, POLL_MS);
      this.sleeping.add(wakeUp);
    });
  }

  /** Reads one file. False when none waits. */
  async runNext(): Promise<boolean> {
    const job = await this.queue.claim();
    if (!job) return false;
    const content = await this.read(job);
    if (content && !(await this.queue.succeed(job, content))) {
      this.logger.warn('A file was read too late: the job is gone');
    }
    return true;
  }

  private async read(
    job: ClaimedJob,
  ): Promise<Record<string, unknown> | undefined> {
    try {
      return await this.extractor.read(Buffer.from(job.file));
    } catch (error) {
      if (error instanceof ResumeFileError) {
        // The model's refusal of a request may also be our fault
        if (error.cause) this.logFailure(error.cause);
        await this.queue.fail(job, error.problem);
      } else {
        this.logFailure(error);
        if (job.attempts < ATTEMPTS_MAX) await this.queue.retry(job);
        else await this.queue.fail(job, 'FAILED');
      }
      return undefined;
    }
  }

  private logFailure(error: unknown): void {
    this.logger.error('Reading a resume file failed', error);
    reportError(error, { operation: 'read-resume-file' });
  }

  private async cleanUp(): Promise<void> {
    try {
      const failed = await this.queue.cleanUp();
      if (failed) this.logger.warn(`Gave up ${failed} files nobody could read`);
    } catch (error) {
      this.logger.error('Cleaning the queue of files failed', error);
      reportError(error, { operation: 'clean-parse-queue' });
    }
  }
}
