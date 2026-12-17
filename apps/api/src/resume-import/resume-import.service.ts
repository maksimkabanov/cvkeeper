import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { Entitlements, Use } from '../entitlements/entitlements.service';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import {
  ImportedResumeDto,
  ResumeFileProblemDto,
  ResumeImportStatusDto,
} from './dto/resume-import.dto';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';

/** Largest file; the gateway lets a little more through for this route. */
export const RESUME_FILE_MAX_BYTES = 5 * 1024 * 1024;

/** Files read at the same time by this process: each is held in memory. */
export const CONCURRENT_READS_MAX = 3;

/** The header may come after some other bytes, as PDF readers allow. */
const isPdf = (file: Buffer) => file.subarray(0, 1024).includes('%PDF-');

@Injectable()
export class ResumeImportService {
  private readonly logger = new Logger(ResumeImportService.name);
  private reading = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
    private readonly extractor: ResumeExtractor,
  ) {}

  async status(userId: string): Promise<ResumeImportStatusDto> {
    return {
      enabled: this.extractor.enabled,
      maxFileBytes: RESUME_FILE_MAX_BYTES,
      ...(await this.entitlements.allowance(userId, 'parses')),
    };
  }

  /** Reads a PDF into a draft. Neither the file nor the draft is stored. */
  async read(userId: string, file: Buffer): Promise<ImportedResumeDto> {
    if (!this.extractor.enabled) {
      throw new ServiceUnavailableException('Reading files is switched off');
    }
    if (!isPdf(file)) throw refusal(new ResumeFileError('NOT_A_PDF'));
    if (this.reading >= CONCURRENT_READS_MAX) {
      throw new ServiceUnavailableException('Too many files are being read');
    }

    this.reading += 1;
    try {
      const use = await this.spend(userId);
      try {
        return { content: await this.extractor.read(file) };
      } catch (error) {
        await this.giveBack(use);
        throw this.answerTo(error);
      }
    } finally {
      this.reading -= 1;
    }
  }

  /**
   * Counts the reading before it starts. The attempt of the day stays counted
   * even when the reading fails, since the model is paid for it.
   */
  private spend(userId: string): Promise<Use> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      // No use in reading a file whose profile could not be saved
      await this.entitlements.assertProfileRoom(tx, userId);
      const use = await this.entitlements.spend(tx, userId, 'parses');
      await this.entitlements.spend(tx, userId, 'parseAttempts');
      return use;
    });
  }

  /** Must not hide why the reading failed. */
  private async giveBack(use: Use): Promise<void> {
    try {
      await this.entitlements.giveBack(use);
    } catch (error) {
      this.logger.error('Could not give back a use', error);
      reportError(error, { operation: 'give-back-parse' });
    }
  }

  private answerTo(error: unknown): Error {
    if (error instanceof ResumeFileError) {
      // The model's refusal of a request may also be our fault
      if (error.cause) this.logFailure(error.cause);
      return refusal(error);
    }
    this.logFailure(error);
    return new ServiceUnavailableException('The file could not be read now');
  }

  private logFailure(error: unknown): void {
    this.logger.error('Reading a resume file failed', error);
    reportError(error, { operation: 'read-resume-file' });
  }
}

function refusal({ problem, message }: ResumeFileError) {
  const exception = new UnprocessableEntityException();
  const body: ResumeFileProblemDto = {
    statusCode: exception.getStatus(),
    message,
    code: problem,
  };
  return new UnprocessableEntityException(body);
}
