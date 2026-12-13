import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { ResetPasswordDto } from '../dto/auth.dto';
import {
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { CodeMailService } from '../mail/code-mail.service';
import { PrismaService } from '../prisma.service';
import { TokenService } from '../tokens/token.service';
import { findUserByEmail } from '../users';

/** Sets a new password with a code sent to the account's email. */
@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly emailCodes: EmailCodeService,
    private readonly codeMail: CodeMailService,
  ) {}

  /** Sends a reset code. Same answer whether or not the account exists. */
  async forgotPassword(email: string): Promise<{ success: boolean }> {
    const user = await findUserByEmail(this.prisma, email);
    if (user) {
      await this.codeMail.sendCode(user, EmailCodePurpose.RESET_PASSWORD);
    }
    return { success: true };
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

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(dto.password, 10),
        emailVerified: user.emailVerified ?? new Date(),
      },
    });
    await this.tokens.revokeAllUserTokens(user.id);

    return { success: true };
  }
}
