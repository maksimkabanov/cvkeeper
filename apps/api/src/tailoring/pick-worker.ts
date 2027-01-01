import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import { UnpaidModelError } from '../language-model/unpaid';
import { type ClaimedPick, CONCURRENT_PICKS, PickQueue } from './pick-queue';
import type { Picking } from './picking';
import { ResumeTailor, TailoringError } from './resume-tailor';
import { ATTEMPTS_MAX } from './tailor-queue';

/** Asks the model what of a history suits a vacancy. */
@Injectable()
export class PickWorker extends QueueWorker {
  constructor(
    private readonly queue: PickQueue,
    private readonly tailor: ResumeTailor,
  ) {
    super('pick-queue', CONCURRENT_PICKS);
  }

  protected override get enabled(): boolean {
    return this.tailor.enabled;
  }

  async runNext(): Promise<boolean> {
    const job = await this.queue.claim();
    if (!job) return false;
    const picking = await this.ask(job);
    if (picking && !(await this.queue.succeed(job, picking))) {
      this.logger.warn('A history was read too late: the job is gone');
    }
    return true;
  }

  private async ask(job: ClaimedPick): Promise<Picking | undefined> {
    try {
      return await this.tailor.pick(job.input);
    } catch (error) {
      if (error instanceof TailoringError) {
        await this.queue.fail(job, error.problem);
        return undefined;
      }
      this.logger.error('Picking from a history failed', error);
      reportError(error, { operation: 'pick-experience' });
      if (error instanceof UnpaidModelError) await this.queue.failUnpaid(job);
      else if (job.attempts < ATTEMPTS_MAX) await this.queue.retry(job);
      else await this.queue.fail(job, 'FAILED');
      return undefined;
    }
  }

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (failed) this.logger.warn(`Gave up ${failed} picks nobody could make`);
  }
}
