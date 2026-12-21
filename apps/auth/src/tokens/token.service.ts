import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getJwtPrivateKey, JWT_ALGORITHM } from '@repo/common-auth';
import * as crypto from 'crypto';

import { PrismaService } from '../prisma.service';
import { getJwtRefreshSecret, JWT_REFRESH_ALGORITHM } from '../refresh-secret';
import { ACCESS_TOKEN_TTL_MS, refreshTokenTtlMs } from '../token-lifetimes';
import { AuthSession, SafeUser } from '../types';
import { ActiveUser, findActiveUser, limitsIdOf } from '../users';

/** Issues, rotates and revokes access and refresh tokens. */
@Injectable()
export class TokenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  /** Starts a session: a new token pair for the user. */
  async createSession(
    user: ActiveUser,
    persistent: boolean,
  ): Promise<AuthSession> {
    const tokens = await this.generateAndSaveTokens(user, persistent);
    return { user: cleanUser(user), tokens, persistent };
  }

  // ==========================================
  // REFRESH TOKENS WITH ROTATION
  // ==========================================
  async refresh(userId: string, refreshToken: string): Promise<AuthSession> {
    const tokenHash = hashToken(refreshToken);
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

    const user = await findActiveUser(this.prisma, userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Issue a new pair, keeping the "remember me" choice of the old token
    const { persistent } = matchedTokenRecord;
    const tokens = await this.generateAndSaveTokens(user, persistent);

    return {
      user: cleanUser(user),
      tokens,
      persistent,
    };
  }

  // ==========================================
  // LOGOUT
  // ==========================================
  async logout(refreshToken: string): Promise<{ success: boolean }> {
    const tokenHash = hashToken(refreshToken);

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

  /** Signs the user out everywhere. */
  async revokeAllUserTokens(userId: string) {
    return this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  /** Whether the session of a refresh token was started with "remember me". */
  async isPersistent(userId: string, refreshToken?: string): Promise<boolean> {
    if (!refreshToken) return false;
    const record = await this.prisma.refreshToken.findFirst({
      where: { tokenHash: hashToken(refreshToken), userId },
    });
    return record?.persistent ?? false;
  }

  private async generateAndSaveTokens(user: ActiveUser, persistent: boolean) {
    const userId = user.id;
    // `limitsId` tells the other services whose limits the user spends
    const payload = {
      sub: userId,
      email: user.email,
      limitsId: limitsIdOf(user),
    };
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
    const tokenHash = hashToken(refreshToken);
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
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** What a client may see of the account. */
export function cleanUser({
  id,
  name,
  email,
  emailVerified,
  createdAt,
  updatedAt,
}: ActiveUser): SafeUser {
  return { id, name, email, emailVerified, createdAt, updatedAt };
}
