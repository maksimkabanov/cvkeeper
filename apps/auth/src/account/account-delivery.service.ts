import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ACCOUNT_DELETION_AUDIENCE,
  getJwtPrivateKey,
  JWT_ALGORITHM,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { PrismaService } from '../prisma.service';

const RETRY_INTERVAL_MS = 60 * 1000;
const REQUEST_TIMEOUT_MS = 10 * 1000;
const TOKEN_TTL_SECONDS = 60;

/** Where the api listens inside the network, not the public gateway. */
export function readApiInternalUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const url = env.API_INTERNAL_URL?.trim();
  if (url) return url.replace(/\/+$/, '');
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'Environment variable API_INTERNAL_URL is required in production',
    );
  }
  return 'http://127.0.0.1:3002';
}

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
  private readonly apiUrl = readApiInternalUrl();
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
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
      const token = await this.jwtService.signAsync(
        {},
        {
          privateKey: getJwtPrivateKey(),
          algorithm: JWT_ALGORITHM,
          subject: userId,
          audience: ACCOUNT_DELETION_AUDIENCE,
          expiresIn: TOKEN_TTL_SECONDS,
        },
      );
      const response = await fetch(`${this.apiUrl}/internal/user-data`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`api answered ${response.status}`);

      await this.prisma.accountDeletion.deleteMany({ where: { userId } });
    } catch (error) {
      this.logger.warn(
        `Data of deleted user ${userId} is not deleted yet, will retry: ${String(error)}`,
      );
      reportError(error, { operation: 'delete-user-data' });
    }
  }
}
