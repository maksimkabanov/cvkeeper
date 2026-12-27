import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import type {
  CreateLetterDto,
  LastVacancyDto,
  LetterDto,
  LettersDto,
} from './dto/letter.dto';
import { LetterQueue } from './letter-queue';
import { LetterWorker } from './letter-worker';
import { ResumeTailor } from './resume-tailor';

@Injectable()
export class LettersService {
  constructor(
    private readonly entitlements: Entitlements,
    private readonly tailor: ResumeTailor,
    private readonly queue: LetterQueue,
    private readonly worker: LetterWorker,
  ) {}

  async of(account: Account, profileId: string): Promise<LettersDto> {
    const [offered, allowance, refusal, items] = await Promise.all([
      // Employees of a company get no letters: these use what it pays for
      this.entitlements.mayAddProfiles(account),
      this.entitlements.allowance(account, 'aiActions'),
      this.entitlements.refusalOf(account, ['aiActions', 'aiAttempts']),
      this.queue.of(account.userId, profileId),
    ]);
    return {
      enabled: this.tailor.enabled && offered,
      ...allowance,
      ...(refusal && { refusal }),
      items,
    };
  }

  async add(account: Account, dto: CreateLetterDto): Promise<LettersDto> {
    if (!this.tailor.enabled) {
      throw new ServiceUnavailableException('Letters are switched off');
    }
    if (!(await this.queue.add(account, dto))) throw new NotFoundException();
    this.worker.wake();
    return this.of(account, dto.profileId);
  }

  async lastVacancy(userId: string): Promise<LastVacancyDto> {
    return { text: await this.queue.lastVacancy(userId) };
  }

  async letter(userId: string, id: string): Promise<LetterDto> {
    const letter = await this.queue.letter(userId, id);
    if (!letter) throw new NotFoundException();
    return letter;
  }

  async change(userId: string, id: string, text: string): Promise<LetterDto> {
    if (!(await this.queue.change(userId, id, text))) {
      throw new NotFoundException();
    }
    return this.letter(userId, id);
  }

  async dismiss(userId: string, id: string): Promise<void> {
    if (!(await this.queue.dismiss(userId, id))) throw new NotFoundException();
  }
}
