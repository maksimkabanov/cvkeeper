import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import { storableText } from '../storable-text';
import {
  ImportedResumeDto,
  ResumeFileProblemDto,
  ResumeImportStatusDto,
} from './dto/resume-import.dto';
import { ParseQueue } from './parse-queue';
import { ParseWorker } from './parse-worker';
import { ResumeExtractor } from './resume-extractor';
import { kindOf, problemOfKind } from './resume-file';

/** Largest file; the gateway lets a little more through for this route. */
export const RESUME_FILE_MAX_BYTES = 5 * 1024 * 1024;

export const FILE_NAME_MAX = 255;

@Injectable()
export class ResumeImportService {
  constructor(
    private readonly entitlements: Entitlements,
    private readonly extractor: ResumeExtractor,
    private readonly queue: ParseQueue,
    private readonly worker: ParseWorker,
  ) {}

  async status(account: Account): Promise<ResumeImportStatusDto> {
    const [mayAdd, allowance, refusal, job] = await Promise.all([
      this.entitlements.mayAddProfiles(account),
      this.entitlements.allowance(account, 'parses'),
      // What `ParseQueue.add` checks
      this.entitlements.refusalOf(account, [
        'profiles',
        'parses',
        'parseAttempts',
      ]),
      this.queue.current(account.userId),
    ]);
    return {
      enabled: this.extractor.enabled && mayAdd,
      maxFileBytes: RESUME_FILE_MAX_BYTES,
      ...allowance,
      ...(refusal && { refusal }),
      ...(job && { job }),
    };
  }

  /** Puts a file into the queue and answers with the time left. */
  async add(
    account: Account,
    file: { buffer: Buffer; originalname: string },
  ): Promise<ResumeImportStatusDto> {
    if (!this.extractor.enabled) {
      throw new ServiceUnavailableException('Reading files is switched off');
    }
    if (!kindOf(file.buffer)) throw notReadable(file.buffer);
    const name = storableText(file.originalname.slice(0, FILE_NAME_MAX));
    await this.queue.add(account, name, file.buffer);
    this.worker.wake();
    return this.status(account);
  }

  async result(userId: string, id: string): Promise<ImportedResumeDto> {
    const job = await this.queue.result(userId, id);
    if (!job) throw new NotFoundException();
    return {
      fileName: job.fileName,
      content: job.result as Record<string, unknown>,
    };
  }

  async dismiss(userId: string, id: string): Promise<void> {
    if (!(await this.queue.dismiss(userId, id))) throw new NotFoundException();
  }
}

function notReadable(file: Buffer) {
  const exception = new UnprocessableEntityException();
  const body: ResumeFileProblemDto = {
    statusCode: exception.getStatus(),
    message: 'The file is neither a PDF nor a DOCX document',
    code: problemOfKind(file),
  };
  return new UnprocessableEntityException(body);
}
