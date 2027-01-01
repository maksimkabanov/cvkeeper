import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import { PrismaService } from '../../prisma.service';
import { DAY_MS } from '../../durations';

/** How long a new account may wait for its email to be confirmed. */
const UNVERIFIED_ACCOUNT_TTL_MS = 7 * DAY_MS;
/**
 * How long a deleted account keeps the hash of its email, so that a new
 * account of the email goes on with the limits used. Longer than the longest
 * limit over time (`plans.ts` of the api), as short as that allows: the hash
 * is personal data.
 */
const DELETED_EMAIL_HASH_TTL_MS = 30 * DAY_MS;

/** How long a request of a company is kept, answered or not: the privacy policy names it. */
const BUSINESS_REQUEST_TTL_MS = 365 * DAY_MS;

/**
 * Deletes refresh tokens, email codes and invitations of companies a day after they stopped working, the
 * emptied feedback of deleted accounts and accounts whose email was not
 * confirmed in a week, requests of companies after a year, and forgets the email hashes of deleted accounts after
 * 30 days, on start and then once a day. The day matters: the daily limits
 * count stored codes, invitations and feedback. Two auth containers may both do it.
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
      // Of deleted accounts: emptied, kept only for the daily limit
      await this.prisma.feedback.deleteMany({
        where: { text: null, createdAt: { lt: dayAgo } },
      });
      await this.prisma.companyInvitation.deleteMany({
        where: { expiresAt: { lt: dayAgo } },
      });
      await this.prisma.businessRequest.deleteMany({
        where: {
          createdAt: { lt: new Date(Date.now() - BUSINESS_REQUEST_TTL_MS) },
        },
      });
      // They never signed in, so nothing else of theirs is stored
      await this.prisma.account.deleteMany({
        where: {
          emailVerified: null,
          deletedAt: null,
          createdAt: { lt: new Date(Date.now() - UNVERIFIED_ACCOUNT_TTL_MS) },
        },
      });
      await this.prisma.account.updateMany({
        where: {
          emailHash: { not: null },
          deletedAt: { lt: new Date(Date.now() - DELETED_EMAIL_HASH_TTL_MS) },
        },
        data: { emailHash: null },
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
