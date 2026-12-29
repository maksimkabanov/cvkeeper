import { Injectable, Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import * as crypto from 'crypto';

import { EmailCode } from '../../generated/client';
import { keyedHash } from '../keyed-hash';
import { MailVia } from '../mail/mail.service';
import { PrismaService } from '../../prisma.service';
import { ActiveUser, idsWithLimitsOf, lockUnchangedUser } from '../users';
import { DAY_MS } from '../../durations';

/** What a code is for; stored in `EmailCode.purpose`. */
export const EmailCodePurpose = {
  VERIFY_EMAIL: 'VERIFY_EMAIL',
  RESET_PASSWORD: 'RESET_PASSWORD',
  CHANGE_EMAIL: 'CHANGE_EMAIL',
} as const;
export type EmailCodePurpose =
  (typeof EmailCodePurpose)[keyof typeof EmailCodePurpose];

/** A code works for 15 minutes. */
export const EMAIL_CODE_TTL_MS = 15 * 60 * 1000;
/** After this many wrong guesses the code stops working. */
export const EMAIL_CODE_MAX_ATTEMPTS = 5;
/** A new code of the same purpose can be sent once a minute. */
export const EMAIL_CODE_RESEND_COOLDOWN_MS = 60 * 1000;

/**
 * Codes of one purpose a user can get in 24 hours. With the guesses per code it
 * bounds how often a code can be guessed, whatever number of IPs take part.
 */
export const EMAIL_CODES_PER_USER_A_DAY = 10;
/**
 * Codes sent to all users in 24 hours, through both servers. Bounds what the
 * own server sends, whose address loses trust when it sends much at once.
 */
export const EMAIL_CODES_A_DAY = 2000;
/**
 * Codes sent through Resend in 24 hours. Its free plan sends 100 emails a day
 * (`deploy/README.md`); the rest is a margin. Over it codes go through the own
 * server.
 */
export const RESEND_CODES_A_DAY = 90;

export const EMAIL_CODE_PATTERN = /^\d{6}$/;

/**
 * One-time 6-digit codes sent by email (email verification, password reset,
 * email change).
 * Only a keyed hash is stored; a new code replaces the previous one.
 */
@Injectable()
export class EmailCodeService {
  private readonly logger = new Logger(EmailCodeService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a code and returns it in plain text for the email, or `null` when
   * the previous code of this purpose was sent less than a minute ago or a
   * daily limit is reached (the previous code stays valid). Also `null` when
   * the email or the password changed since `user` was read. `sentVia` is the
   * server the code will go through, `newEmail` the address a CHANGE_EMAIL
   * code is for.
   */
  async issue(
    user: ActiveUser,
    purpose: EmailCodePurpose,
    { sentVia, newEmail }: { sentVia: MailVia; newEmail?: string },
  ): Promise<string | null> {
    const userId = user.id;
    const now = new Date();
    // Before the transaction: it counts over other connections
    if (await this.isDailyLimitReached(userId, purpose, now)) return null;

    // Locked, so that requests at the same moment get one code
    return this.prisma.$transaction(async (tx) => {
      if (!(await lockUnchangedUser(tx, user))) return null;

      const latest = await tx.emailCode.findFirst({
        where: { userId, purpose },
        orderBy: { createdAt: 'desc' },
      });
      if (
        latest &&
        now.getTime() - latest.createdAt.getTime() <
          EMAIL_CODE_RESEND_COOLDOWN_MS
      ) {
        return null;
      }

      await tx.emailCode.updateMany({
        where: { userId, purpose, consumedAt: null },
        data: { consumedAt: now },
      });

      const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
      await tx.emailCode.create({
        data: {
          userId,
          purpose,
          codeHash: this.hash(userId, purpose, code),
          newEmail,
          sentVia,
          expiresAt: new Date(now.getTime() + EMAIL_CODE_TTL_MS),
        },
      });
      return code;
    });
  }

  /**
   * Checks a code and uses it up. Returns `false` for a wrong, expired, used
   * or over-guessed code. Every check counts as an attempt.
   */
  async consume(
    userId: string,
    purpose: EmailCodePurpose,
    code: string,
  ): Promise<boolean> {
    return (await this.use(userId, purpose, code)) !== null;
  }

  /**
   * As `consume`, for a CHANGE_EMAIL code: returns the address it was sent
   * to, the only one it confirms, or `null`.
   */
  async consumeEmailChange(
    userId: string,
    code: string,
  ): Promise<string | null> {
    const used = await this.use(userId, EmailCodePurpose.CHANGE_EMAIL, code);
    return used?.newEmail ?? null;
  }

  private async use(
    userId: string,
    purpose: EmailCodePurpose,
    code: string,
  ): Promise<EmailCode | null> {
    if (!EMAIL_CODE_PATTERN.test(code)) return null;

    const now = new Date();
    const record = await this.prisma.emailCode.findFirst({
      where: { userId, purpose, consumedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) return null;

    // Count the attempt atomically, so parallel guesses cannot exceed the limit
    const counted = await this.prisma.emailCode.updateMany({
      where: {
        id: record.id,
        consumedAt: null,
        attempts: { lt: EMAIL_CODE_MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });
    if (counted.count === 0) return null;

    const expected = Buffer.from(record.codeHash, 'hex');
    const actual = Buffer.from(this.hash(userId, purpose, code), 'hex');
    if (!crypto.timingSafeEqual(expected, actual)) return null;

    // Only one request may use the code
    const used = await this.prisma.emailCode.updateMany({
      where: { id: record.id, consumedAt: null },
      data: { consumedAt: now },
    });
    return used.count === 1 ? record : null;
  }

  /**
   * When codes go out again, while all users together got
   * `EMAIL_CODES_A_DAY` in the last 24 hours; `null` while they go out. The
   * same for every email, so a public route may tell it.
   */
  async codesOfAllAvailableAt(now = new Date()): Promise<Date | null> {
    const availableAt = await this.availableAt({}, EMAIL_CODES_A_DAY, now);
    if (availableAt) {
      // Nobody can sign up or reset a password now: someone has to look
      const error = new Error('Daily limit of email codes reached');
      this.logger.error(error.message);
      reportError(error, { operation: 'email-codes-daily-limit' });
    }
    return availableAt;
  }

  /** Whether fewer than `RESEND_CODES_A_DAY` codes went through Resend in 24 hours. */
  async resendCodesLeft(now = new Date()): Promise<boolean> {
    const where = { sentVia: MailVia.RESEND };
    return (await this.availableAt(where, RESEND_CODES_A_DAY, now)) === null;
  }

  /**
   * When the user can get a code of this purpose again, after
   * `EMAIL_CODES_PER_USER_A_DAY` in the last 24 hours; `null` while they can.
   * Tells whether the account exists: only for a signed-in user.
   */
  async codesOfUserAvailableAt(
    userId: string,
    purpose: EmailCodePurpose,
    now = new Date(),
  ): Promise<Date | null> {
    // A deleted account of the same email counts too (`User.limitsId`)
    const where = { userId: { in: await this.sameLimits(userId) }, purpose };
    return this.availableAt(where, EMAIL_CODES_PER_USER_A_DAY, now);
  }

  /** Counts the stored codes: the cleanup keeps them for more than a day. */
  private async isDailyLimitReached(
    userId: string,
    purpose: EmailCodePurpose,
    now: Date,
  ): Promise<boolean> {
    return (
      (await this.codesOfUserAvailableAt(userId, purpose, now)) !== null ||
      (await this.codesOfAllAvailableAt(now)) !== null
    );
  }

  /**
   * `null` while fewer than `limit` codes of `where` were made in the last 24
   * hours; else when enough of them are older than that for one more.
   */
  private async availableAt(
    where: Record<string, unknown>,
    limit: number,
    now: Date,
  ): Promise<Date | null> {
    const createdAt = { gt: new Date(now.getTime() - DAY_MS) };
    const made = await this.prisma.emailCode.count({
      where: { ...where, createdAt },
    });
    if (made < limit) return null;

    const oldest = await this.prisma.emailCode.findMany({
      where: { ...where, createdAt },
      orderBy: { createdAt: 'asc' },
      take: made - limit + 1,
      select: { createdAt: true },
    });
    const freeing = oldest[oldest.length - 1];
    return new Date(freeing.createdAt.getTime() + DAY_MS);
  }

  /** The ids of the accounts that share the limits of the user. */
  private async sameLimits(userId: string): Promise<string[]> {
    const user = await this.prisma.account.findUnique({
      where: { id: userId },
    });
    return user ? idsWithLimitsOf(this.prisma, user) : [userId];
  }

  private hash(userId: string, purpose: EmailCodePurpose, code: string) {
    return keyedHash('cvkeeper email code', `${userId}:${purpose}:${code}`);
  }
}
