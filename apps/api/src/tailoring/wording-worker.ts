import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import { UnpaidModelError } from '../language-model/unpaid';
import { ResumeTailor, TailoringError } from './resume-tailor';
import { ATTEMPTS_MAX } from './tailor-queue';
import type { WordedAnswer } from './wording';
import {
  type ClaimedWording,
  CONCURRENT_WORDINGS,
  WordingQueue,
} from './wording-queue';

/** Asks the model to word the answers of the queue. */
@Injectable()
export class WordingWorker extends QueueWorker {
  constructor(
    private readonly queue: WordingQueue,
    private readonly tailor: ResumeTailor,
  ) {
    super('wording-queue', CONCURRENT_WORDINGS);
  }

  protected override get enabled(): boolean {
    return this.tailor.enabled;
  }

  async runNext(): Promise<boolean> {
    const job = await this.queue.claim();
    if (!job) return false;
    const texts = await this.ask(job);
    if (texts && !(await this.queue.succeed(job, texts))) {
      this.logger.warn('Answers were worded too late: the job is gone');
    }
    return true;
  }

  private async ask(job: ClaimedWording): Promise<WordedAnswer[] | undefined> {
    try {
      return await this.tailor.word(job.input);
    } catch (error) {
      if (error instanceof TailoringError) {
        await this.queue.fail(job);
        return undefined;
      }
      this.logger.error('Wording answers failed', error);
      reportError(error, { operation: 'word-answers' });
      if (error instanceof UnpaidModelError) await this.queue.failUnpaid(job);
      else if (job.attempts < ATTEMPTS_MAX) await this.queue.retry(job);
      else await this.queue.fail(job);
      return undefined;
    }
  }

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (failed) this.logger.warn(`Gave up ${failed} requests to word answers`);
  }
}
