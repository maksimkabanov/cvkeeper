import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { LimitReachedException } from '../entitlements/limit-reached';
import { JobStatus } from '../generated/client';
import type { PrintedPdf } from '../prints/renderer-client';
import type { SharedPdfDto, SharedPdfLimitDto } from './dto/resume-link.dto';
import { LinkChanged, type OpenResume } from './open-resume';
import { SharedPrintQueue } from './shared-print-queue';
import { SharedPrintWorker } from './shared-print-worker';

/** How long one request waits for a PDF before it tells how long it takes. */
export const PDF_ANSWER_MS = 5_000;

/** Another container may print it, so its end is looked up. */
const LOOK_EVERY_MS = 300;

/** The PDFs readers of a link or an offer download. */
@Injectable()
export class SharedPdfsService {
  constructor(
    private readonly queue: SharedPrintQueue,
    private readonly worker: SharedPrintWorker,
  ) {}

  /**
   * Has the PDFs made, unless they are there. What to print is read on every
   * look: a closed link stops at once, and of a changed one the new version is made.
   */
  async prepare(
    look: () => Promise<OpenResume | OpenResume[]>,
    signal: AbortSignal,
  ): Promise<SharedPdfDto> {
    const end = Date.now() + PDF_ANSWER_MS;
    const done = new Set<string>();
    for (;;) {
      const missing: string[] = [];
      for (const resume of [await look()].flat()) {
        if (done.has(resume.page)) continue;
        const status = await this.queue.find(resume.page);
        if (status === JobStatus.FAILED) {
          throw new ServiceUnavailableException('The PDF cannot be made now');
        }
        if (status === JobStatus.DONE) {
          done.add(resume.page);
          continue;
        }
        if (status === undefined) await this.add(resume);
        missing.push(resume.page);
      }
      if (missing.length === 0) return { ready: true };
      if (Date.now() >= end || signal.aborted) {
        // Some may have been asked for before the others
        const waits = missing.map((page) => this.queue.secondsLeft(page));
        return {
          ready: false,
          waitSeconds: Math.max(...(await Promise.all(waits))),
        };
      }
      await this.worker.untilJobEnds(LOOK_EVERY_MS);
    }
  }

  /** The PDF of this version, once `prepare` has made it. */
  async pdf({ page }: OpenResume): Promise<PrintedPdf> {
    const printed = await this.queue.pdf(page);
    if (!printed) throw new NotFoundException('There is no PDF yet');
    return printed;
  }

  /** Refuses (404) unless all are there. Keeps them for `JUST_USED_SECONDS`. */
  async assertMade(resumes: OpenResume[]): Promise<void> {
    for (const { page } of resumes) {
      if ((await this.queue.find(page)) !== JobStatus.DONE) {
        throw new NotFoundException('There is no PDF yet');
      }
    }
  }

  private async add(resume: OpenResume): Promise<void> {
    try {
      await this.queue.add(resume, await resume.request());
      this.worker.wake();
    } catch (error) {
      // Looked at again by the loop
      if (error instanceof LinkChanged) return;
      if (!(error instanceof LimitReachedException)) throw error;
      // Without the numbers: they are about the owner, not about the reader
      const body: SharedPdfLimitDto = {
        statusCode: HttpStatus.FORBIDDEN,
        message: 'No more new PDFs of this resume today',
        code: 'PDF_LIMIT_REACHED',
      };
      throw new ForbiddenException(body);
    }
  }
}
