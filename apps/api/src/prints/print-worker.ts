import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import {
  ATTEMPTS_MAX,
  type ClaimedPrint,
  CONCURRENT_PRINTS,
  PrintQueue,
} from './print-queue';
import {
  type PrintedPdf,
  RendererClient,
  RendererRefusal,
} from './renderer-client';

/** Has the renderer print the jobs of the queue. */
@Injectable()
export class PrintWorker extends QueueWorker {
  constructor(
    private readonly queue: PrintQueue,
    private readonly renderer: RendererClient,
  ) {
    super('print-queue', CONCURRENT_PRINTS);
  }

  /** Prints one document. False when none waits. */
  async runNext(): Promise<boolean> {
    await this.queue.cancelAbandoned();
    const job = await this.queue.claim();
    if (!job) return false;
    const printed = await this.print(job);
    if (printed && !(await this.queue.succeed(job, printed))) {
      this.logger.warn('A document was printed too late: the job is gone');
    }
    return true;
  }

  /** The failures are reported where their cause is known: see `RendererClient`. */
  private async print({
    id,
    attempts,
    request,
  }: ClaimedPrint): Promise<PrintedPdf | undefined> {
    const run = { id, attempts };
    const started = Date.now();
    try {
      const printed = await this.renderer.print(request);
      this.queue.tookMs(Date.now() - started);
      return printed;
    } catch (error) {
      this.logger.error('Printing a document failed', error);
      if (error instanceof RendererRefusal && error.final) {
        await this.queue.fail(run, 'REFUSED');
      } else if (attempts < ATTEMPTS_MAX) {
        await this.queue.retry(run);
      } else {
        await this.queue.fail(run, 'FAILED');
      }
      return undefined;
    }
  }

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (!failed) return;
    this.logger.error(`Gave up ${failed} prints nobody finished`);
    reportError(new Error('Gave up prints nobody finished'), {
      operation: 'print-queue',
    });
  }
}
