import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';
import { Entitlements } from '../entitlements/entitlements.service';
import { JobStatus } from '../generated/client';
import type { PrintAllowanceDto } from './dto/print-allowance.dto';
import type { PrintJobDto } from './dto/print-job.dto';
import { PrintQueue } from './print-queue';
import { PrintWorker } from './print-worker';
import type { PrintedPdf } from './renderer-client';

/** How long one request waits for a print to end before it answers. */
export const JOB_WAIT_MS = 25_000;

/** The same for a PDF in one request. Below the 60 s the gateway waits. */
export const PDF_WAIT_MS = 50_000;

/** Another container may print the job, so its end is looked up. */
const LOOK_EVERY_MS = 300;

const isOver = ({ status }: PrintJobDto) =>
  status === JobStatus.DONE || status === JobStatus.FAILED;

@Injectable()
export class PrintsService {
  constructor(
    private readonly entitlements: Entitlements,
    private readonly queue: PrintQueue,
    private readonly worker: PrintWorker,
  ) {}

  allowance(account: Account): Promise<PrintAllowanceDto> {
    return this.entitlements.allowance(account, 'prints');
  }

  /** Puts a print into the queue and answers with its place there. */
  async add(account: Account, request: unknown): Promise<PrintJobDto> {
    const id = await this.queue.add(account, request);
    this.worker.wake();
    return this.job(account.userId, id);
  }

  /** The print once it is over, or as it is after `waitMs`. */
  async wait(
    userId: string,
    id: string,
    waitMs = JOB_WAIT_MS,
  ): Promise<PrintJobDto> {
    const end = Date.now() + waitMs;
    for (;;) {
      const job = await this.job(userId, id);
      if (isOver(job) || Date.now() >= end) return job;
      await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY_MS));
    }
  }

  async pdf(userId: string, id: string): Promise<PrintedPdf> {
    const printed = await this.queue.pdf(userId, id);
    if (!printed) throw new NotFoundException();
    return printed;
  }

  /**
   * Prints within one request, for pages of the workplace that know no jobs.
   * A print that takes too long is given up, as nobody would fetch its PDF.
   */
  async print(
    account: Account,
    request: unknown,
    waitMs = PDF_WAIT_MS,
  ): Promise<PrintedPdf> {
    const { userId } = account;
    const { id } = await this.add(account, request);
    let job = await this.wait(userId, id, waitMs);
    if (!isOver(job)) {
      if (await this.queue.abandon(id)) {
        const error = new ServiceUnavailableException(
          'Printing took too long, try again',
        );
        reportError(error, { operation: 'print-queue' });
        throw error;
      }
      // It ended at the last moment
      job = await this.job(userId, id);
    }
    if (job.status === JobStatus.DONE) {
      const printed = await this.pdf(userId, id);
      await this.queue.dismiss(userId, id);
      return printed;
    }
    throw job.problem === 'REFUSED'
      ? new UnprocessableEntityException('The document cannot be printed')
      : new ServiceUnavailableException(
          'The document could not be printed, try again shortly',
        );
  }

  private async job(userId: string, id: string): Promise<PrintJobDto> {
    const job = await this.queue.find(userId, id);
    if (!job) throw new NotFoundException();
    return job;
  }
}
