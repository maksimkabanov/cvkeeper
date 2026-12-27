import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import {
  AccountDeactivatedDto,
  CodeSentDto,
  EmailNotVerifiedDto,
  LoginDto,
  RegisterDto,
  RegisterResult,
  VerifyEmailDto,
} from '../dto/auth.dto';
import { assertNotDeactivated } from '../company/company-account';
import {
  EmailCodePurpose,
  EmailCodeService,
} from '../email-codes/email-code.service';
import { Role } from '../../generated/client';
import { normalizeEmail } from '../email';
import { CodeMailService } from '../mail/code-mail.service';
import type { MailLanguage } from '../mail/mail-language';
import { AccountPlansService } from '../plans/account-plans.service';
import { PrismaService } from '../../prisma.service';
import { cleanUser, TokenService } from '../tokens/token.service';
import { AuthSession, CurrentAccount } from '../types';
import { hashEmail } from '../email-hash';
import {
  asActive,
  findUserByEmail,
  limitsIdOf,
  rethrowTakenEmail,
  findActiveUser,
} from '../users';

/** Accounts and sign-in: registration, email verification, login, profile. */
@Injectable()
export class SignInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly emailCodes: EmailCodeService,
    private readonly codeMail: CodeMailService,
    private readonly plans: AccountPlansService,
  ) {}

  // ==========================================
  // REGISTER
  // ==========================================
  /**
   * Creates an account with an unverified email and sends a verification
   * code. No session yet: it is issued by `verifyEmail`.
   */
  async register(
    dto: RegisterDto,
    language: MailLanguage,
  ): Promise<RegisterResult> {
    // Before the account is made: without a code it could not be confirmed
    await this.codeMail.assertCodesLeftToday();

    const existingUser = await findUserByEmail(this.prisma, dto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const email = normalizeEmail(dto.email);
    // A deleted account of this email passes on the limits it used and the
    // block on sharing, which `api` keeps under the same `limitsId`
    const deleted = await this.prisma.account.findFirst({
      where: { emailHash: hashEmail(email), deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
    });

    const user = asActive(
      await this.prisma.account
        .create({
          data: {
            email,
            name: dto.name,
            passwordHash,
            limitsId: deleted && limitsIdOf(deleted),
            sharingBlockedAt: deleted?.sharingBlockedAt,
          },
        })
        .catch(rethrowTakenEmail),
    );

    // Waits for Resend: the 409 above tells anyway that the email is taken
    const { checkSpam } = await this.codeMail.sendCode(
      user,
      EmailCodePurpose.VERIFY_EMAIL,
      language,
      { wait: true },
    );

    return { email: user.email, checkSpam };
  }

  // ==========================================
  // EMAIL VERIFICATION
  // ==========================================
  async verifyEmail(dto: VerifyEmailDto): Promise<AuthSession> {
    const user = await findUserByEmail(this.prisma, dto.email);
    if (
      !user ||
      user.emailVerified ||
      !(await this.emailCodes.consume(
        user.id,
        EmailCodePurpose.VERIFY_EMAIL,
        dto.code,
      ))
    ) {
      throw new BadRequestException('Invalid or expired code');
    }

    const verified = asActive(
      await this.prisma.account.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      }),
    );

    return this.tokens.createSession(verified, dto.rememberMe ?? false);
  }

  /**
   * Sends a new verification code. Answers the same whether or not the
   * account exists, so it cannot be used to probe emails.
   */
  async resendVerification(
    email: string,
    language: MailLanguage,
  ): Promise<CodeSentDto> {
    await this.codeMail.assertCodesLeftToday();
    // Before the lookup: the same for every email
    const checkSpam = await this.codeMail.verificationCheckSpam();
    const user = await findUserByEmail(this.prisma, email);
    if (user && !user.emailVerified) {
      await this.codeMail.sendCode(
        user,
        EmailCodePurpose.VERIFY_EMAIL,
        language,
      );
    }
    return { success: true, checkSpam };
  }

  // ==========================================
  // LOGIN
  // ==========================================
  async login(dto: LoginDto, language: MailLanguage): Promise<AuthSession> {
    const user = await findUserByEmail(this.prisma, dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Both checked only after the password, so they reveal nothing to strangers
    if (user.deactivatedAt) {
      const body: AccountDeactivatedDto = {
        statusCode: HttpStatus.FORBIDDEN,
        message: 'The company has deactivated the account',
        code: 'ACCOUNT_DEACTIVATED',
      };
      throw new ForbiddenException(body);
    }
    // A fresh code goes out, so the client can show the code form at once.
    if (!user.emailVerified) {
      await this.codeMail.assertCodesLeftToday();
      const { checkSpam } = await this.codeMail.sendCode(
        user,
        EmailCodePurpose.VERIFY_EMAIL,
        language,
      );
      const body: EmailNotVerifiedDto = {
        statusCode: HttpStatus.FORBIDDEN,
        message: 'Email is not verified',
        checkSpam,
      };
      throw new ForbiddenException(body);
    }

    return this.tokens.createSession(user, dto.rememberMe ?? false);
  }

  // ==========================================
  // GET CURRENT USER PROFILE
  // ==========================================
  async me(userId: string): Promise<CurrentAccount> {
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new NotFoundException('User not found');
    assertNotDeactivated(user);
    const newPlans = await this.plans.newPlansOf(limitsIdOf(user));

    return {
      ...cleanUser(user),
      // Nothing at all for the others, so their answer does not hint at it
      ...(user.role === Role.ADMIN && { admin: true as const }),
      ...(user.companyId && { ofCompany: true as const }),
      ...(user.features.length > 0 && { features: user.features }),
      ...(newPlans.length > 0 && { newPlans }),
    };
  }
}
