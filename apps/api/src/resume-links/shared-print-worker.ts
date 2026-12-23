import { Injectable } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { QueueWorker } from '../jobs/queue-worker';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import { SharedPrintQueue } from './shared-print-queue';

/** Has the renderer print the PDFs for the readers of links. */
@Injectable()
export class SharedPrintWorker extends QueueWorker {
  constructor(
    private readonly queue: SharedPrintQueue,
    private readonly renderer: RendererClient,
  ) {
    super('shared-print-queue', 1);
  }

  /** Prints one document. False when none waits, or another container prints. */
  async runNext(): Promise<boolean> {
    const job = await this.queue.claim();
    if (!job) return false;
    const { id, attempts, request } = job;
    const run = { id, attempts };
    const started = Date.now();
    try {
      const printed = await this.renderer.print(request);
      this.queue.tookMs(Date.now() - started);
      await this.queue.succeed(run, printed);
    } catch (error) {
      // Reported where its cause is known: see `RendererClient`
      this.logger.error('Printing a shared resume failed', error);
      await this.queue.failed(
        run,
        error instanceof RendererRefusal && error.final,
      );
    }
    return true;
  }

  protected async cleanQueue(): Promise<void> {
    const failed = await this.queue.cleanUp();
    if (!failed) return;
    this.logger.error(`Gave up ${failed} shared prints nobody finished`);
    reportError(new Error('Gave up shared prints nobody finished'), {
      operation: 'shared-print-queue',
    });
  }
}
