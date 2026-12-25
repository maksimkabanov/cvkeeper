import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import {
  CreateTailoringDto,
  TailoringDto,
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
    const [allowance, refusal, job] = await Promise.all([
      this.entitlements.allowance(account, 'aiActions'),
      // What `TailorQueue.add` checks
      this.entitlements.refusalOf(account, ['aiActions', 'aiAttempts']),
      this.queue.current(account.userId, profileId),
    ]);
    return {
      enabled: this.tailor.enabled,
      ...allowance,
      ...(refusal && { refusal }),
      ...(job && { job }),
    };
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
