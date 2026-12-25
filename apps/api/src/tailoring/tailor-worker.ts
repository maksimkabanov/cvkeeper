import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import { UnpaidModelError } from '../language-model/unpaid';
import { ResumeTailor, type Tailoring, TailoringError } from './resume-tailor';
import {
  ATTEMPTS_MAX,
  type ClaimedTailoring,
  CONCURRENT_TAILORINGS,
  TailorQueue,
} from './tailor-queue';

/** Asks the model for the edits of the queue. */
@Injectable()
export class TailorWorker extends QueueWorker {
  constructor(
    private readonly queue: TailorQueue,
    private readonly tailor: ResumeTailor,
  ) {
    super('tailor-queue', CONCURRENT_TAILORINGS);
  }

  protected override get enabled(): boolean {
    return this.tailor.enabled;
  }

  async runNext(): Promise<boolean> {
    const job = await this.queue.claim();
    if (!job) return false;
    const tailoring = await this.ask(job);
    if (tailoring && !(await this.queue.succeed(job, tailoring))) {
      this.logger.warn('A vacancy was read too late: the job is gone');
    }
    return true;
  }

  private async ask(job: ClaimedTailoring): Promise<Tailoring | undefined> {
    const started = Date.now();
    try {
      const tailoring = await this.tailor.tailor(job.input);
      this.queue.tookMs(Date.now() - started);
      return tailoring;
    } catch (error) {
      if (error instanceof TailoringError) {
        await this.queue.fail(job, error.problem);
        return undefined;
      }
      this.logger.error('Tailoring a resume failed', error);
      reportError(error, { operation: 'tailor-resume' });
      if (error instanceof UnpaidModelError) await this.queue.failUnpaid(job);
      else if (job.attempts < ATTEMPTS_MAX) await this.queue.retry(job);
      else await this.queue.fail(job, 'FAILED');
      return undefined;
    }
  }

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (failed)
      this.logger.warn(`Gave up ${failed} vacancies nobody could read`);
  }
}
