import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import { PrismaService } from '../prisma.service';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Deletes refresh tokens and email codes a day after they stopped working, on
 * start and then once a day. Nothing reads them by then: the pause between two
 * codes is a minute. Two auth containers may both do it.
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
    } catch (error) {
      this.logger.error('Could not delete stale tokens and codes', error);
      reportError(error, { operation: 'delete-stale-tokens' });
    }
  }
}
