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
import { LinkChanged, type OpenLink, OpenLinks } from './open-links';
import { SharedPrintQueue } from './shared-print-queue';
import { SharedPrintWorker } from './shared-print-worker';

/** How long one request waits for a PDF before it tells how long it takes. */
export const PDF_ANSWER_MS = 5_000;

/** Another container may print it, so its end is looked up. */
const LOOK_EVERY_MS = 300;

/** The PDFs readers of a link download. */
@Injectable()
export class SharedPdfsService {
  constructor(
    private readonly links: OpenLinks,
    private readonly queue: SharedPrintQueue,
    private readonly worker: SharedPrintWorker,
  ) {}

  /**
   * Has the PDF of the link made, unless it is there. The link is read on every
   * look: a closed one stops at once, and of a changed one the new version is made.
   */
  async prepare(
    code: string,
    readerId: string | undefined,
    signal: AbortSignal,
  ): Promise<SharedPdfDto> {
    const end = Date.now() + PDF_ANSWER_MS;
    for (;;) {
      const link = await this.links.open(code, readerId);
      const status = await this.queue.find(link.page);
      if (status === JobStatus.DONE) return { ready: true };
      if (status === JobStatus.FAILED) {
        throw new ServiceUnavailableException('The PDF cannot be made now');
      }
      if (status === undefined) await this.add(link);
      if (Date.now() >= end || signal.aborted) {
        return {
          ready: false,
          waitSeconds: await this.queue.secondsLeft(link.page),
        };
      }
      await new Promise((resolve) => setTimeout(resolve, LOOK_EVERY_MS));
    }
  }

  /** The PDF of the link as it is now, once `prepare` has made it. */
  async pdf(code: string, readerId: string | undefined): Promise<PrintedPdf> {
    const { page } = await this.links.open(code, readerId);
    const printed = await this.queue.pdf(page);
    if (!printed) throw new NotFoundException('There is no PDF yet');
    return printed;
  }

  private async add(link: OpenLink): Promise<void> {
    try {
      await this.queue.add(link, await this.links.request(link));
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
