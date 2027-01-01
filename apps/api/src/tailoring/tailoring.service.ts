import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { managedBy } from '../access/membership';
import { Entitlements } from '../entitlements/entitlements.service';
import { PrismaService } from '../prisma.service';
import {
  CreateTailoringDto,
  CreateTailoringsDto,
  TailoringAllowanceDto,
  TailoringDto,
  TailoringsDto,
  TailoringStatusDto,
  WordAnswersDto,
} from './dto/tailoring.dto';
import { ResumeTailor } from './resume-tailor';
import { TailorQueue } from './tailor-queue';
import { TailorWorker } from './tailor-worker';
import { WordingQueue } from './wording-queue';
import { WordingWorker } from './wording-worker';

@Injectable()
export class TailoringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: Entitlements,
    private readonly tailor: ResumeTailor,
    private readonly queue: TailorQueue,
    private readonly worker: TailorWorker,
    private readonly wordings: WordingQueue,
    private readonly wordingWorker: WordingWorker,
  ) {}

  async status(
    account: Account,
    profileId: string,
  ): Promise<TailoringStatusDto> {
    const [allowance, job, coveredVacancyId] = await Promise.all([
      this.allowance(account),
      this.queue.current(account.userId, profileId),
      this.queue.coveredVacancy(account, profileId),
    ]);
    return {
      ...allowance,
      ...(job && { job }),
      ...(coveredVacancyId && { coveredVacancyId }),
    };
  }

  private async allowance(account: Account): Promise<TailoringAllowanceDto> {
    const [offered, allowance, refusal] = await Promise.all([
      this.entitlements.mayTailor(account),
      this.entitlements.allowance(account, 'aiActions'),
      // What `TailorQueue.add` checks
      this.entitlements.refusalOf(account, ['aiActions', 'aiAttempts']),
    ]);
    return {
      enabled: this.tailor.enabled && offered,
      ...allowance,
      ...(refusal && { refusal }),
    };
  }

  /** What a manager of a company has asked for lately, for whatever profile. */
  async recent(account: Account): Promise<TailoringsDto> {
    await managedBy(this.prisma, account.userId);
    const [allowance, { remaining: attempts }, items] = await Promise.all([
      this.allowance(account),
      this.entitlements.allowance(account, 'aiAttempts'),
      this.queue.recent(account.userId),
    ]);
    return { ...allowance, attempts, items };
  }

  async addMany(
    account: Account,
    dto: CreateTailoringsDto,
  ): Promise<TailoringsDto> {
    if (!this.tailor.enabled) {
      throw new ServiceUnavailableException('Tailoring is switched off');
    }
    if (!(await this.queue.addMany(account, dto))) {
      throw new NotFoundException();
    }
    this.worker.wake();
    return this.recent(account);
  }

  async add(
    account: Account,
    dto: CreateTailoringDto,
  ): Promise<TailoringStatusDto> {
    if (!this.tailor.enabled) {
      throw new ServiceUnavailableException('Tailoring is switched off');
    }
    if (!(await this.queue.add(account, dto))) throw new NotFoundException();
    this.worker.wake();
    return this.status(account, dto.profileId);
  }

  async result(userId: string, id: string): Promise<TailoringDto> {
    const tailoring = await this.queue.result(userId, id);
    if (!tailoring) throw new NotFoundException();
    const wording = await this.wordings.of(id);
    return { ...tailoring, ...(wording && { wording }) };
  }

  async word(
    account: Account,
    id: string,
    dto: WordAnswersDto,
  ): Promise<TailoringDto> {
    if (!this.tailor.enabled) {
      throw new ServiceUnavailableException('Tailoring is switched off');
    }
    if (!(await this.wordings.add(account, id, dto))) {
      throw new NotFoundException();
    }
    this.wordingWorker.wake();
    return this.result(account.userId, id);
  }

  async dismiss(userId: string, id: string): Promise<void> {
    if (!(await this.queue.dismiss(userId, id))) throw new NotFoundException();
  }
}
