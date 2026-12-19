import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { AccountService } from '../account/account.service';
import { normalizeEmail } from '../email';
import { EmailCodeService } from '../email-codes/email-code.service';
import { CodeMailService } from '../mail/code-mail.service';
import { PrismaService } from '../prisma.service';
import { TokenService } from '../tokens/token.service';
import { AuthSession } from '../types';
import {
  asActive,
  findActiveUser,
  findUserByEmail,
  rethrowTakenEmail,
} from '../users';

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
  ): Promise<void> {
    // First, so a stolen session cannot be used to probe emails
    const user = await this.account.confirmPassword(userId, password);

    const email = normalizeEmail(newEmail);
    if (email === user.email) {
      throw new BadRequestException('This is already the email of the account');
    }
    if (await findUserByEmail(this.prisma, email)) {
      throw new ConflictException('User with this email already exists');
    }

    // Not silent, unlike the other codes: the last one may have gone to
    // another address, and the user would wait for a mail that never comes
    if (!(await this.codeMail.sendEmailChangeCode(user.id, email))) {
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
    refreshToken?: string,
  ): Promise<AuthSession> {
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new UnauthorizedException('User not found');

    const newEmail = await this.emailCodes.consumeEmailChange(userId, code);
    if (!newEmail) throw new BadRequestException('Invalid or expired code');

    const persistent = await this.tokens.isPersistent(userId, refreshToken);
    const now = new Date();
    // The address may have been taken since the code was sent: the unique
    // column decides
    const [changed] = await this.prisma
      .$transaction([
        this.prisma.user.update({
          where: { id: userId },
          data: { email: newEmail, emailVerified: now },
        }),
        this.prisma.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: now },
        }),
        // Such as a password reset code in the old mailbox
        this.prisma.emailCode.updateMany({
          where: { userId, consumedAt: null },
          data: { consumedAt: now },
        }),
      ])
      .catch(rethrowTakenEmail);

    this.codeMail.sendEmailChangedNotice(user.email);
    return this.tokens.createSession(asActive(changed), persistent);
  }
}
