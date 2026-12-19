import { Injectable, Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import * as crypto from 'crypto';

import { EmailCode } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { limitsIdOf } from '../users';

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
 * Codes sent to all users in 24 hours. The mail provider's free plan sends 100
 * emails a day (`deploy/README.md`); the rest is left for notices without a code.
 */
export const EMAIL_CODES_A_DAY = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export const EMAIL_CODE_PATTERN = /^\d{6}$/;

/**
 * One-time 6-digit codes sent by email (email verification, password reset,
 * email change).
 * Only a SHA-256 hash is stored; a new code replaces the previous one.
 */
@Injectable()
export class EmailCodeService {
  private readonly logger = new Logger(EmailCodeService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a code and returns it in plain text for the email, or `null` when
   * the previous code of this purpose was sent less than a minute ago or a
   * daily limit is reached (the previous code stays valid). `newEmail` is the
   * address a CHANGE_EMAIL code is for.
   */
  async issue(
    userId: string,
    purpose: EmailCodePurpose,
    newEmail?: string,
  ): Promise<string | null> {
    const now = new Date();

    const latest = await this.prisma.emailCode.findFirst({
      where: { userId, purpose },
      orderBy: { createdAt: 'desc' },
    });
    if (
      latest &&
      now.getTime() - latest.createdAt.getTime() < EMAIL_CODE_RESEND_COOLDOWN_MS
    ) {
      return null;
    }
    if (await this.isDailyLimitReached(userId, purpose, now)) return null;

    await this.prisma.emailCode.updateMany({
      where: { userId, purpose, consumedAt: null },
      data: { consumedAt: now },
    });

    const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.prisma.emailCode.create({
      data: {
        userId,
        purpose,
        codeHash: this.hash(userId, purpose, code),
        newEmail,
        expiresAt: new Date(now.getTime() + EMAIL_CODE_TTL_MS),
      },
    });

    return code;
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

  /** Counts the stored codes: the cleanup keeps them for more than a day. */
  private async isDailyLimitReached(
    userId: string,
    purpose: EmailCodePurpose,
    now: Date,
  ): Promise<boolean> {
    const createdAt = { gt: new Date(now.getTime() - DAY_MS) };

    // A deleted account of the same email counts too (`User.limitsId`)
    const ofUser = await this.prisma.emailCode.count({
      where: {
        userId: { in: await this.sameLimits(userId) },
        purpose,
        createdAt,
      },
    });
    if (ofUser >= EMAIL_CODES_PER_USER_A_DAY) return true;

    const ofAll = await this.prisma.emailCode.count({ where: { createdAt } });
    if (ofAll < EMAIL_CODES_A_DAY) return false;

    // Nobody can sign up or reset a password now: someone has to look
    const error = new Error('Daily limit of email codes reached');
    this.logger.error(error.message);
    reportError(error, { operation: 'email-codes-daily-limit' });
    return true;
  }

  /** The ids of the accounts that share the limits of the user. */
  private async sameLimits(userId: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return [userId];
    const limitsId = limitsIdOf(user);
    const accounts = await this.prisma.user.findMany({
      where: { OR: [{ id: limitsId }, { limitsId }] },
      select: { id: true },
    });
    return [...new Set([userId, ...accounts.map(({ id }) => id)])];
  }

  private hash(userId: string, purpose: EmailCodePurpose, code: string) {
    return crypto
      .createHash('sha256')
      .update(`${userId}:${purpose}:${code}`)
      .digest('hex');
  }
}
