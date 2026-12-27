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
import type { PrintReadyDto } from './dto/print-ready.dto';
import { PrintQueue } from './print-queue';
import { PrintWorker } from './print-worker';
import type { PrintedPdf } from './renderer-client';

/** How long one request waits for a print to end before it answers. */
export const JOB_WAIT_MS = 25_000;

/** The same for a PDF in one request. Below the 60 s the gateway waits. */
export const PDF_WAIT_MS = 50_000;

/** Another container may print the job, so its end is looked up. */
const LOOK_EVERY_MS = 300;

/** How often a request tells that somebody waits. Well below `AWAY_MS`. */
const KEEP_EVERY_MS = 5_000;

const isOver = ({ status }: PrintJobDto) =>
  status === JobStatus.DONE || status === JobStatus.FAILED;

type WaitOptions = { waitMs?: number; signal?: AbortSignal };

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

  /** Whether asking for this print would cost nothing. */
  async ready(userId: string, request: unknown): Promise<PrintReadyDto> {
    return { ready: await this.queue.isReady(userId, request) };
  }

  /** Puts a print into the queue and answers with the time left. */
  async add(account: Account, request: unknown): Promise<PrintJobDto> {
    const id = await this.queue.add(account, request);
    this.worker.wake();
    return this.withTime(account.userId, await this.job(account.userId, id));
  }

  /**
   * The print once it is over, or as it is after `waitMs` or when `signal`
   * tells that the user has left. A print that nobody waits for is given up
   * (`AWAY_MS`), so the wait keeps it.
   */
  async wait(
    userId: string,
    id: string,
    { waitMs = JOB_WAIT_MS, signal }: WaitOptions = {},
  ): Promise<PrintJobDto> {
    const end = Date.now() + waitMs;
    let keepAt = 0;
    for (;;) {
      const over = Date.now() >= end || signal?.aborted;
      // Also at the end: the next request comes a moment later
      if (over || Date.now() >= keepAt) {
        await this.queue.keep(userId, id);
        keepAt = Date.now() + KEEP_EVERY_MS;
      }
      const job = await this.job(userId, id);
      if (isOver(job)) return job;
      if (over) return this.withTime(userId, job);
      await this.worker.untilJobEnds(LOOK_EVERY_MS);
    }
  }

  async pdf(userId: string, id: string): Promise<PrintedPdf> {
    const printed = await this.queue.pdf(userId, id);
    if (!printed) throw new NotFoundException();
    return printed;
  }

  /**
   * Prints within one request, for pages of the workplace that know no jobs.
   * One that takes too long is left to the queue: another tab may wait for the
   * same print, and without one it is given up like any other.
   */
  async print(
    account: Account,
    request: unknown,
    waitMs = PDF_WAIT_MS,
  ): Promise<PrintedPdf> {
    const { userId } = account;
    const { id } = await this.add(account, request);
    const job = await this.wait(userId, id, { waitMs });
    if (!isOver(job)) {
      const error = new ServiceUnavailableException(
        'Printing took too long, try again',
      );
      reportError(error, { operation: 'print-queue' });
      throw error;
    }
    if (job.status === JobStatus.DONE) {
      return this.pdf(userId, id);
    }
    throw job.problem === 'REFUSED'
      ? new UnprocessableEntityException('The document cannot be printed')
      : new ServiceUnavailableException(
          'The document could not be printed, try again shortly',
        );
  }

  private async withTime(
    userId: string,
    job: PrintJobDto,
  ): Promise<PrintJobDto> {
    const secondsLeft = await this.queue.secondsLeft(userId, job.id);
    return { ...job, ...(secondsLeft !== undefined && { secondsLeft }) };
  }

  private async job(userId: string, id: string): Promise<PrintJobDto> {
    const job = await this.queue.find(userId, id);
    if (!job) throw new NotFoundException();
    return job;
  }
}
