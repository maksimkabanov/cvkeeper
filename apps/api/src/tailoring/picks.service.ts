import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { membershipOf } from '../access/membership';
import { Entitlements } from '../entitlements/entitlements.service';
import { PrismaService } from '../prisma.service';
import type { CreatePickDto, PickDto, PickStatusDto } from './dto/pick.dto';
import { PickQueue } from './pick-queue';
import { PickWorker } from './pick-worker';
import { ResumeTailor } from './resume-tailor';

@Injectable()
export class PicksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: Entitlements,
    private readonly tailor: ResumeTailor,
    private readonly queue: PickQueue,
    private readonly worker: PickWorker,
  ) {}

  async status(account: Account): Promise<PickStatusDto> {
    const [membership, allowance, refusal, job] = await Promise.all([
      membershipOf(this.prisma, account.userId),
      this.entitlements.allowance(account, 'aiActions'),
      // What `PickQueue.add` checks
      this.entitlements.refusalOf(account, ['aiActions', 'aiAttempts']),
      this.queue.current(account.userId),
    ]);
    return {
      enabled: this.tailor.enabled && !membership,
      ...allowance,
      ...(refusal && { refusal }),
      ...(job && { job }),
    };
  }

  async add(account: Account, dto: CreatePickDto): Promise<PickStatusDto> {
    if (!this.tailor.enabled) {
      throw new ServiceUnavailableException('Picking is switched off');
    }
    await this.queue.add(account, dto);
    this.worker.wake();
    return this.status(account);
  }

  async result(userId: string, id: string): Promise<PickDto> {
    const picking = await this.queue.result(userId, id);
    if (!picking) throw new NotFoundException();
    return picking;
  }

  async dismiss(userId: string, id: string): Promise<void> {
    if (!(await this.queue.dismiss(userId, id))) throw new NotFoundException();
  }
}
