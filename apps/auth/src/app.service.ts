import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getJwtPrivateKey, JWT_ALGORITHM } from '@repo/common-auth';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

import {
  LoginDto,
  RegisterDto,
  RegisterResult,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';
import {
  EMAIL_CODE_TTL_MS,
  EmailCodePurpose,
  EmailCodeService,
} from './email-codes/email-code.service';
import { User } from './generated/client';
import { normalizeEmail } from './email';
import { codeEmail } from './mail/code-emails';
import { MailService } from './mail/mail.service';
import { PrismaService } from './prisma.service';
import { getJwtRefreshSecret, JWT_REFRESH_ALGORITHM } from './refresh-secret';
import { ACCESS_TOKEN_TTL_MS, refreshTokenTtlMs } from './token-lifetimes';
import { AuthSession, SafeUser } from './types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailCodes: EmailCodeService,
    private readonly mail: MailService,
  ) {}

  private readonly logger = new Logger(AuthService.name);

  // ==========================================
  // REGISTER
  // ==========================================
  /**
   * Creates an account with an unverified email and sends a verification
   * code. No session yet: it is issued by `verifyEmail`.
   */
  async register(dto: RegisterDto): Promise<RegisterResult> {
    const existingUser = await this.findUserByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: normalizeEmail(dto.email),
        name: dto.name,
        passwordHash,
      },
    });

    await this.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);

    return { email: user.email };
  }

  // ==========================================
  // EMAIL VERIFICATION
  // ==========================================
  async verifyEmail(dto: VerifyEmailDto): Promise<AuthSession> {
    const user = await this.findUserByEmail(dto.email);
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

    const verified = await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: new Date() },
    });

    return this.createSession(verified, dto.rememberMe ?? false);
  }

  /**
   * Sends a new verification code. Answers the same whether or not the
   * account exists, so it cannot be used to probe emails.
   */
  async resendVerification(email: string): Promise<{ success: boolean }> {
    const user = await this.findUserByEmail(email);
    if (user && !user.emailVerified) {
      await this.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);
    }
    return { success: true };
  }

  // ==========================================
  // PASSWORD RESET
  // ==========================================
  /** Sends a reset code. Same answer whether or not the account exists. */
  async forgotPassword(email: string): Promise<{ success: boolean }> {
    const user = await this.findUserByEmail(email);
    if (user) {
      await this.sendCode(user, EmailCodePurpose.RESET_PASSWORD);
    }
    return { success: true };
  }

  /**
   * Sets a new password and signs the user out everywhere. The code proves
   * the user owns the email, so an unverified email becomes verified.
   */
  async resetPassword(dto: ResetPasswordDto): Promise<{ success: boolean }> {
    const user = await this.findUserByEmail(dto.email);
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
    await this.revokeAllUserTokens(user.id);

    return { success: true };
  }

  // ==========================================
  // LOGIN
  // ==========================================
  async login(dto: LoginDto): Promise<AuthSession> {
    const user = await this.findUserByEmail(dto.email);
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

    // Checked only after the password, so it reveals nothing to strangers.
    // A fresh code goes out, so the client can show the code form at once.
    if (!user.emailVerified) {
      await this.sendCode(user, EmailCodePurpose.VERIFY_EMAIL);
      throw new ForbiddenException('Email is not verified');
    }

    return this.createSession(user, dto.rememberMe ?? false);
  }

  // ==========================================
  // REFRESH TOKENS WITH ROTATION
  // ==========================================
  async refresh(userId: string, refreshToken: string): Promise<AuthSession> {
    const tokenHash = this.hashToken(refreshToken);
    const now = new Date();

    const matchedTokenRecord = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
      },
    });

    if (!matchedTokenRecord) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Revoke the old token only if it is still active, in the same query:
    // of two parallel requests with one token, only one gets a new pair.
    const revoked = await this.prisma.refreshToken.updateMany({
      where: { id: matchedTokenRecord.id, revokedAt: null },
      data: { revokedAt: now },
    });
    if (revoked.count !== 1) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Issue a new pair, keeping the "remember me" choice of the old token
    const { persistent } = matchedTokenRecord;
    const tokens = await this.generateAndSaveTokens(
      user.id,
      user.email,
      persistent,
    );

    return {
      user: this.cleanUser(user),
      tokens,
      persistent,
    };
  }

  // ==========================================
  // LOGOUT
  // ==========================================
  async logout(refreshToken: string): Promise<{ success: boolean }> {
    const tokenHash = this.hashToken(refreshToken);

    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return { success: true };
  }

  // ==========================================
  // GET CURRENT USER PROFILE
  // ==========================================
  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // ==========================================
  // HELPER METHODS
  // ==========================================
  private async createSession(
    user: User,
    persistent: boolean,
  ): Promise<AuthSession> {
    const tokens = await this.generateAndSaveTokens(
      user.id,
      user.email,
      persistent,
    );
    return { user: this.cleanUser(user), tokens, persistent };
  }

  /**
   * Issues a code and emails it. Within the resend cooldown nothing is sent
   * and the previous code stays valid. A mail failure is logged, not thrown,
   * so the response does not reveal whether the account exists; the user
   * can ask for the code again.
   */
  private async sendCode(user: User, purpose: EmailCodePurpose) {
    const code = await this.emailCodes.issue(user.id, purpose);
    if (!code) return;

    try {
      await this.mail.send(
        codeEmail(user.email, purpose, code, EMAIL_CODE_TTL_MS / 60_000),
      );
    } catch (error) {
      this.logger.error(`Failed to send ${purpose} code`, error);
    }
  }

  private async generateAndSaveTokens(
    userId: string,
    email: string,
    persistent: boolean,
  ) {
    const payload = { sub: userId, email };
    const refreshTtlMs = refreshTokenTtlMs(persistent);

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        privateKey: getJwtPrivateKey(),
        algorithm: JWT_ALGORITHM,
        expiresIn: Math.floor(ACCESS_TOKEN_TTL_MS / 1000),
      }),
      // A random id makes every refresh token unique, even two issued to one
      // user in the same second (its hash is a unique column)
      this.jwtService.signAsync(
        { ...payload, jti: crypto.randomUUID() },
        {
          secret: getJwtRefreshSecret(),
          algorithm: JWT_REFRESH_ALGORITHM,
          expiresIn: Math.floor(refreshTtlMs / 1000),
        },
      ),
    ]);

    // A refresh token is a signed, high-entropy JWT: SHA-256 is enough
    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + refreshTtlMs);

    await this.saveRefreshToken(userId, tokenHash, expiresAt, persistent);

    return { accessToken, refreshToken };
  }

  private async saveRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    persistent: boolean,
  ) {
    return this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
        persistent,
      },
    });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  async revokeAllUserTokens(userId: string) {
    return this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private async findUserByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
    });
  }

  private cleanUser(user: User): SafeUser {
    const { passwordHash: _passwordHash, ...cleanUser } = user;
    return cleanUser;
  }
}
