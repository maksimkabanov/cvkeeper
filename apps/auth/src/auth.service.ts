import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { LoginDto, LoginResult, RegisterDto } from './dto/auth.dto';
import type { User } from '@repo/database';
import { Prisma } from '@repo/database';
import { PrismaService } from './prisma.service';

type RefreshTokenWithUser = Prisma.RefreshTokenGetPayload<{
  include: { user: true };
}>;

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
  async register(dto: RegisterDto): Promise<LoginResult> {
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

    const tokens = await this.generateAndSaveTokens(user.id, user.email);

    return {
      user,
      tokens,
    };
  }

  // ==========================================
  // LOGIN
  // ==========================================
  async login(dto: LoginDto): Promise<LoginResult> {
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

    const tokens = await this.generateAndSaveTokens(user.id, user.email);

    return {
      user: { ...user, passwordHash: null },
      tokens,
    };
  }

  // ==========================================
  // REFRESH TOKENS WITH ROTATION
  // ==========================================
  async refresh(userId: string, refreshToken: string): Promise<LoginResult> {
    const userTokens = await this.prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    // Задаем правильный тип переменной
    let matchedTokenRecord: RefreshTokenWithUser | null = null;

    for (const record of userTokens) {
      const isMatch = await bcrypt.compare(refreshToken, record.tokenHash);
      if (isMatch) {
        matchedTokenRecord = record;
        break;
      }
    }

    if (!matchedTokenRecord || !matchedTokenRecord.user) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // 4. Генерируем новую пару токенов
    const user = matchedTokenRecord.user;
    const tokens = await this.generateAndSaveTokens(user.id, user.email);

    return {
      user: { ...user, passwordHash: null },
      tokens,
    };
  }

  // ==========================================
  // LOGOUT
  // ==========================================
  async logout(refreshToken: string): Promise<{ success: boolean }> {
    const activeTokens = await this.prisma.refreshToken.findMany({
      where: {
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    for (const record of activeTokens) {
      const isMatch = await bcrypt.compare(refreshToken, record.tokenHash);
      if (isMatch) {
        await this.revokeRefreshToken(record.tokenHash);
        break;
      }
    }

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
  private async generateAndSaveTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_ACCESS_SECRET || 'ACCESS_SECRET',
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET || 'REFRESH_SECRET',
        expiresIn: '7d',
      }),
    ]);

    // Hash the refresh token before saving
    const tokenHash = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.saveRefreshToken(userId, tokenHash, expiresAt);

    return { accessToken, refreshToken };
  }

  private async saveRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ) {
    return this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }

  private async findValidRefreshToken(tokenHash: string) {
    return this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
      },
    });
  }

  async revokeRefreshToken(tokenHash: string) {
    return this.prisma.refreshToken.update({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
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
}
