import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ACCOUNT_DELETION_AUDIENCE } from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { InternalApiService } from '../internal-api.service';
import { PrismaService } from '../prisma.service';

const RETRY_INTERVAL_MS = 60 * 1000;

/**
 * Has the api delete the data of deleted accounts. Every `AccountDeletion`
 * row is an order not confirmed yet; they are retried once a minute and on
 * start. Deleting twice does no harm, so two auth containers may both do it.
 */
@Injectable()
export class AccountDeliveryService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(AccountDeliveryService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
  ) {}

  onApplicationBootstrap() {
    void this.deliverPending();
    this.timer = setInterval(
      () => void this.deliverPending(),
      RETRY_INTERVAL_MS,
    );
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Never rejects: what fails stays in the table for the next run. */
  async deliverPending(): Promise<void> {
    try {
      const pending = await this.prisma.accountDeletion.findMany({
        orderBy: { requestedAt: 'asc' },
      });
      for (const { userId } of pending) await this.deliver(userId);
    } catch (error) {
      this.logger.error('Could not read pending account deletions', error);
      reportError(error, { operation: 'read-account-deletions' });
    }
  }

  /** Never rejects, see `deliverPending`. */
  async deliver(userId: string): Promise<void> {
    try {
      await this.api.delete('/internal/user-data', {
        subject: userId,
        audience: ACCOUNT_DELETION_AUDIENCE,
      });
      await this.prisma.accountDeletion.deleteMany({ where: { userId } });
    } catch (error) {
      this.logger.warn(
        `Data of deleted user ${userId} is not deleted yet, will retry: ${String(error)}`,
      );
      reportError(error, { operation: 'delete-user-data' });
    }
  }
}
