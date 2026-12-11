import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getJwtPrivateKey, JWT_ALGORITHM } from '@repo/common-auth';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

import { LoginDto, RegisterDto } from './dto/auth.dto';
import { User } from './generated/client';
import { PrismaService } from './prisma.service';
import { getJwtRefreshSecret, JWT_REFRESH_ALGORITHM } from './refresh-secret';
import { ACCESS_TOKEN_TTL_MS, refreshTokenTtlMs } from './token-lifetimes';
import { AuthSession, SafeUser } from './types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private readonly logger = new Logger(AuthService.name);

  // ==========================================
  // REGISTER
  // ==========================================
  async register(dto: RegisterDto): Promise<AuthSession> {
    const existingUser = await this.findUserByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
      },
    });

    const persistent = dto.rememberMe ?? false;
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
  // LOGIN
  // ==========================================
  async login(dto: LoginDto): Promise<AuthSession> {
    const user = await this.findUserByEmail(dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const persistent = dto.rememberMe ?? false;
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
  // REFRESH TOKENS WITH ROTATION
  // ==========================================
  async refresh(userId: string, refreshToken: string): Promise<AuthSession> {
    const tokenHash = this.hashToken(refreshToken);

    // 1. Быстрый поиск токена прямо в базе по SHA-256 хэшу
    const matchedTokenRecord = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!matchedTokenRecord) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // 2. Отозвать старый токен (Критично для Refresh Token Rotation!)
    await this.prisma.refreshToken.update({
      where: { id: matchedTokenRecord.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // 3. Issue a new pair, keeping the "remember me" choice of the old token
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

    // Теперь это сработает, так как хэши совпадают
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
      this.jwtService.signAsync(payload, {
        secret: getJwtRefreshSecret(),
        algorithm: JWT_REFRESH_ALGORITHM,
        expiresIn: Math.floor(refreshTtlMs / 1000),
      }),
    ]);

    // Быстрый и детерминированный SHA-256 хэш вместо bcrypt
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
      where: { email },
    });
  }

  private cleanUser(user: User): SafeUser {
    const { passwordHash: _passwordHash, ...cleanUser } = user;
    return cleanUser;
  }
}
