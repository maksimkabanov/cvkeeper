import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { AccountService } from '../account/account.service';
import { assertOwnAccount } from '../company/company-account';
import { normalizeEmail } from '../email';
import {
  EMAIL_CODES_PER_USER_A_DAY,
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { LimitReachedException } from '../limit-reached';
import { CodeMailService } from '../mail/code-mail.service';
import type { MailLanguage } from '../mail/mail-language';
import { PrismaService } from '../../prisma.service';
import { TokenService } from '../tokens/token.service';
import { AuthSession } from '../types';
import {
  ActiveUser,
  asActive,
  findActiveUser,
  findUserByEmail,
  lockUnchangedUser,
  rethrowTakenEmail,
} from '../users';
import { DAY_MS } from '../../durations';

/** How often the email of an account can change: once in this time. */
const EMAIL_CHANGE_INTERVAL_MS = 30 * DAY_MS;

/** Moves an account to another email, confirmed with a code sent there. */
@Injectable()
export class EmailChangeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly account: AccountService,
    private readonly tokens: TokenService,
    private readonly emailCodes: EmailCodeService,
    private readonly codeMail: CodeMailService,
  ) {}

  /** Sends a code to the new email. The account keeps the old one for now. */
  async requestChange(
    userId: string,
    newEmail: string,
    password: string,
    language: MailLanguage,
  ): Promise<void> {
    // First, so a stolen session cannot be used to probe emails
    const user = await this.account.confirmPassword(userId, password);
    assertOwnAccount(user);

    const email = normalizeEmail(newEmail);
    if (email === user.email) {
      throw new BadRequestException('This is already the email of the account');
    }
    if (await findUserByEmail(this.prisma, email)) {
      throw new ConflictException('User with this email already exists');
    }
    this.assertChangeAllowed(user);

    // Not silent, unlike the other codes: the last one may have gone to
    // another address, and the user would wait for a mail that never comes
    await this.codeMail.assertCodesLeftToday();
    const codesAt = await this.emailCodes.codesOfUserAvailableAt(
      user.id,
      EmailCodePurpose.CHANGE_EMAIL,
    );
    if (codesAt) {
      throw new LimitReachedException(
        'emailCodes',
        EMAIL_CODES_PER_USER_A_DAY,
        codesAt,
      );
    }
    const sent = await this.codeMail.sendEmailChangeCode(user, email, language);
    if (!sent) {
      throw new HttpException(
        'Too many codes requested, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * Changes the email to the address the code was sent to and ends every
   * session, then starts a new one for the device that asked.
   */
  async confirmChange(
    userId: string,
    code: string,
    language: MailLanguage,
    refreshToken?: string,
  ): Promise<AuthSession> {
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new UnauthorizedException('User not found');
    assertOwnAccount(user);
    // A code is asked for only within the limit, and a new code ends the
    // previous one: this check is for a code asked for before a change
    this.assertChangeAllowed(user);

    const newEmail = await this.emailCodes.consumeEmailChange(userId, code);
    if (!newEmail) throw new BadRequestException('Invalid or expired code');

    const persistent = await this.tokens.isPersistent(userId, refreshToken);
    const now = new Date();
    // The address may have been taken since the code was sent: the unique
    // column decides
    const changed = await this.prisma
      .$transaction(async (tx) => {
        // A new password ends an email change asked for with the old one
        if (!(await lockUnchangedUser(tx, user))) {
          throw new BadRequestException('Invalid or expired code');
        }
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: now },
        });
        // Such as a password reset code in the old mailbox
        await tx.emailCode.updateMany({
          where: { userId, consumedAt: null },
          data: { consumedAt: now },
        });
        return tx.account.update({
          where: { id: userId },
          data: { email: newEmail, emailVerified: now, emailChangedAt: now },
        });
      })
      .catch(rethrowTakenEmail);

    this.codeMail.sendEmailChangedNotice(user.email, language);
    return this.tokens.createSession(asActive(changed), persistent);
  }

  /** Refuses with 429 within `EMAIL_CHANGE_INTERVAL_MS` of the last change. */
  private assertChangeAllowed(user: ActiveUser) {
    if (!user.emailChangedAt) return;
    const availableAt = new Date(
      user.emailChangedAt.getTime() + EMAIL_CHANGE_INTERVAL_MS,
    );
    if (availableAt > new Date()) {
      throw new LimitReachedException('emailChanges', 1, availableAt);
    }
  }
}
