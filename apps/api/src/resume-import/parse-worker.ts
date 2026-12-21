import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import { ATTEMPTS_MAX, ClaimedJob, ParseQueue } from './parse-queue';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';

/** Files read at the same time by this process: each is held in memory. */
export const CONCURRENT_READS = 3;

/** Reads the files of the queue. */
@Injectable()
export class ParseWorker extends QueueWorker {
  constructor(
    private readonly queue: ParseQueue,
    private readonly extractor: ResumeExtractor,
  ) {
    super('parse-queue', CONCURRENT_READS);
  }

  /** Without a model files may still be left from when there was one. */
  protected override get enabled(): boolean {
    return this.extractor.enabled;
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

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (failed) this.logger.warn(`Gave up ${failed} files nobody could read`);
  }
}
