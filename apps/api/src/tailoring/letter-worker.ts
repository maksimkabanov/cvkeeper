import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import { UnpaidModelError } from '../language-model/unpaid';
import type { Letter } from './letter';
import {
  type ClaimedLetter,
  CONCURRENT_LETTERS,
  LetterQueue,
} from './letter-queue';
import { ResumeTailor, TailoringError } from './resume-tailor';
import { ATTEMPTS_MAX } from './tailor-queue';

/** Asks the model for the letters of the queue. */
@Injectable()
export class LetterWorker extends QueueWorker {
  constructor(
    private readonly queue: LetterQueue,
    private readonly tailor: ResumeTailor,
  ) {
    super('letter-queue', CONCURRENT_LETTERS);
  }

  protected override get enabled(): boolean {
    return this.tailor.enabled;
  }

  async runNext(): Promise<boolean> {
    const job = await this.queue.claim();
    if (!job) return false;
    const letter = await this.ask(job);
    if (letter && !(await this.queue.succeed(job, letter))) {
      this.logger.warn('A letter was written too late: the job is gone');
    }
    return true;
  }

  private async ask(job: ClaimedLetter): Promise<Letter | undefined> {
    try {
      return await this.tailor.write(job.input);
    } catch (error) {
      if (error instanceof TailoringError) {
        await this.queue.fail(job, error.problem);
        return undefined;
      }
      this.logger.error('Writing a letter failed', error);
      reportError(error, { operation: 'write-letter' });
      if (error instanceof UnpaidModelError) await this.queue.failUnpaid(job);
      else if (job.attempts < ATTEMPTS_MAX) await this.queue.retry(job);
      else await this.queue.fail(job, 'FAILED');
      return undefined;
    }
  }

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (failed)
      this.logger.warn(`Gave up ${failed} letters nobody could write`);
  }
}
