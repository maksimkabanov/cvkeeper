import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { User } from '../generated/client';
import { EmailCodePurpose } from '../email-codes/email-code.service';
import { PrismaService } from '../prisma.service';
import { TokenService } from '../tokens/token.service';
import { AuthSession } from '../types';
import { AccountDeliveryService } from './account-delivery.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delivery: AccountDeliveryService,
    private readonly tokens: TokenService,
  ) {}

  /**
   * Deletes the user with their tokens and codes, and leaves a note to delete
   * their data in the api in the same transaction: the two databases share
   * none, so the api is asked afterwards, until it confirms.
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    await this.confirmPassword(userId, password);

    // deleteMany and upsert: a parallel request may have deleted them already
    await this.prisma.$transaction([
      this.prisma.accountDeletion.upsert({
        where: { userId },
        create: { userId },
        update: {},
      }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.emailCode.deleteMany({ where: { userId } }),
      this.prisma.user.deleteMany({ where: { id: userId } }),
    ]);

    // Not awaited: the account is gone whether or not the api answers now
    void this.delivery.deliver(userId);
  }

  /**
   * Sets a new password and ends every session, then starts a new one for
   * the device that asked, with the "remember me" choice of its old one.
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    refreshToken?: string,
  ): Promise<AuthSession> {
    const user = await this.confirmPassword(userId, currentPassword);
    const persistent = await this.tokens.isPersistent(userId, refreshToken);

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      // An email change asked for with the old password must not go through
      this.prisma.emailCode.updateMany({
        where: {
          userId,
          purpose: EmailCodePurpose.CHANGE_EMAIL,
          consumedAt: null,
        },
        data: { consumedAt: new Date() },
      }),
    ]);
    return this.tokens.createSession(user, persistent);
  }

  /** The signed-in user, once they have given their password. */
  async confirmPassword(userId: string, password: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      // The access token outlived an account deleted on another device
      throw new UnauthorizedException('User not found');
    }
    // 403, not 401: a client takes 401 for an expired access token
    if (
      !user.passwordHash ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      throw new ForbiddenException('Wrong password');
    }
    return user;
  }
}
