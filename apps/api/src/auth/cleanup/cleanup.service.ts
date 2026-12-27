import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

import { dayOf } from '../admin/steps/periods';
import { PrismaService } from '../../prisma.service';

const DAY_MS = 24 * 60 * 60 * 1000;
/** How long a new account may wait for its email to be confirmed. */
export const UNVERIFIED_ACCOUNT_TTL_MS = 7 * DAY_MS;
/**
 * How long a deleted account keeps the hash of its email, so that a new
 * account of the email goes on with the limits used. Longer than the longest
 * limit over time (`plans.ts` of the api), as short as that allows: the hash
 * is personal data.
 */
export const DELETED_EMAIL_HASH_TTL_MS = 30 * DAY_MS;

/** How long a request of a company is kept, answered or not: the privacy policy names it. */
export const BUSINESS_REQUEST_TTL_MS = 365 * DAY_MS;

/**
 * Deletes refresh tokens, email codes and invitations of companies a day after they stopped working, the
 * emptied feedback of deleted accounts and accounts whose email was not
 * confirmed in a week (keeping their number), requests of companies after a year, and forgets the email hashes of deleted accounts after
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

  /**
   * They never signed in, so the api holds nothing of theirs to delete. Their
   * number is kept by the day they signed up, or the steps of the admin page
   * would forget everyone who stopped there.
   */
  private async deleteUnconfirmed(): Promise<void> {
    const stale = {
      emailVerified: null,
      deletedAt: null,
      createdAt: { lt: new Date(Date.now() - UNVERIFIED_ACCOUNT_TTL_MS) },
    };
    const accounts = await this.prisma.account.findMany({
      where: stale,
      select: { createdAt: true },
    });
    const days = new Set(accounts.map((user) => dayOf(user.createdAt)));
    for (const day of [...days].sort()) {
      const from = new Date(day);
      const to = new Date(
        Math.min(from.getTime() + DAY_MS, stale.createdAt.lt.getTime()),
      );
      await this.prisma.$transaction(async (tx) => {
        // Of two containers each counts the rows it deleted itself
        const { count } = await tx.account.deleteMany({
          where: { ...stale, createdAt: { gte: from, lt: to } },
        });
        if (count === 0) return;
        await tx.unconfirmedAccounts.createMany({
          data: [{ day: from }],
          skipDuplicates: true,
        });
        await tx.unconfirmedAccounts.update({
          where: { day: from },
          data: { count: { increment: count } },
        });
      });
    }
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
      await this.deleteUnconfirmed();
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
