import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import { PrismaService } from '../prisma.service';

const DAY_MS = 24 * 60 * 60 * 1000;
/** How long a new account may wait for its email to be confirmed. */
export const UNVERIFIED_ACCOUNT_TTL_MS = 7 * DAY_MS;

/**
 * Deletes refresh tokens and email codes a day after they stopped working and
 * accounts whose email was not confirmed in a week, on start and then once a
 * day. The day matters: the daily limits count stored codes. Two auth
 * containers may both do it.
 */
@Injectable()
export class CleanupService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(CleanupService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    void this.deleteStale();
    this.timer = setInterval(() => void this.deleteStale(), DAY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Never rejects: what is left goes with the next run. */
  async deleteStale(): Promise<void> {
    const dayAgo = new Date(Date.now() - DAY_MS);
    try {
      await this.prisma.refreshToken.deleteMany({
        where: {
          OR: [{ expiresAt: { lt: dayAgo } }, { revokedAt: { lt: dayAgo } }],
        },
      });
      // A used code expires within 15 minutes too
      await this.prisma.emailCode.deleteMany({
        where: { expiresAt: { lt: dayAgo } },
      });
      // Never signed in, so the api holds nothing of theirs to delete
      await this.prisma.user.deleteMany({
        where: {
          emailVerified: null,
          createdAt: { lt: new Date(Date.now() - UNVERIFIED_ACCOUNT_TTL_MS) },
        },
      });
    } catch (error) {
      this.logger.error(
        'Could not delete stale tokens, codes and accounts',
        error,
      );
      reportError(error, { operation: 'delete-stale-tokens' });
    }
  }
}
