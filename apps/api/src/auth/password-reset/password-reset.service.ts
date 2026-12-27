import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { CodeSentDto, ResetPasswordDto } from '../dto/auth.dto';
import {
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { CodeMailService } from '../mail/code-mail.service';
import type { MailLanguage } from '../mail/mail-language';
import { PrismaService } from '../../prisma.service';
import { findUserByEmail, lockActiveUser } from '../users';

/** Sets a new password with a code sent to the account's email. */
@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailCodes: EmailCodeService,
    private readonly codeMail: CodeMailService,
  ) {}

  /**
   * Sends a reset code, through the own server. Same answer whether or not
   * the account exists.
   */
  async forgotPassword(
    email: string,
    language: MailLanguage,
  ): Promise<CodeSentDto> {
    await this.codeMail.assertCodesLeftToday();
    const user = await findUserByEmail(this.prisma, email);
    if (user) {
      await this.codeMail.sendCode(
        user,
        EmailCodePurpose.RESET_PASSWORD,
        language,
      );
    }
    return { success: true, checkSpam: true };
  }

  /**
   * Sets a new password and signs the user out everywhere. The code proves
   * the user owns the email, so an unverified email becomes verified.
   */
  async resetPassword(dto: ResetPasswordDto): Promise<{ success: boolean }> {
    const user = await findUserByEmail(this.prisma, dto.email);
    if (
      !user ||
      !(await this.emailCodes.consume(
        user.id,
        EmailCodePurpose.RESET_PASSWORD,
        dto.code,
      ))
    ) {
      throw new BadRequestException('Invalid or expired code');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      // The code proves the mailbox it was sent to: not after an email change
      const current = await lockActiveUser(tx, user.id);
      if (current?.email !== user.email) {
        throw new BadRequestException('Invalid or expired code');
      }
      await tx.account.update({
        where: { id: user.id },
        data: { passwordHash, emailVerified: current.emailVerified ?? now },
      });
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      // An email change asked for with the old password must not go through
      await tx.emailCode.updateMany({
        where: {
          userId: user.id,
          purpose: EmailCodePurpose.CHANGE_EMAIL,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });
    });

    return { success: true };
  }
}
