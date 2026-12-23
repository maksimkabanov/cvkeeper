import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { EmailCodePurpose } from '../email-codes/email-code.service';
import { hashEmail } from '../email-hash';
import { PrismaService } from '../prisma.service';
import { TokenService } from '../tokens/token.service';
import { AuthSession } from '../types';
import { ActiveUser, findActiveUser, limitsIdOf } from '../users';
import { AccountDeliveryService } from './account-delivery.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delivery: AccountDeliveryService,
    private readonly tokens: TokenService,
  ) {}

  /**
   * Deletes the account: its name, email, password, sessions,
   * requests for plans and what it wrote to us go, and every code stops
   * working. The row stays, marked deleted, with an HMAC of the email, so a new
   * account of that email keeps the limits already used
   * (`SignInService.register`). The codes and the emptied feedback stay until
   * the cleanup, as the daily limits count them. A note to delete the user's data in the api is
   * left in the same transaction: the two databases share none, so the api is
   * asked afterwards, until it confirms.
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.confirmPassword(userId, password);
    const now = new Date();

    // A parallel request may have deleted it already. Not an upsert: of two at
    // once it fails one on the key of the row
    await this.prisma.$transaction([
      this.prisma.accountDeletion.createMany({
        data: [{ userId }],
        skipDuplicates: true,
      }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.planRequest.deleteMany({ where: { userId } }),
      this.prisma.feedback.updateMany({
        where: { userId },
        data: { text: null, page: '', browser: '', viewport: '' },
      }),
      this.prisma.emailCode.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      }),
      // The address an email change was asked for
      this.prisma.emailCode.updateMany({
        where: { userId, newEmail: { not: null } },
        data: { newEmail: null },
      }),
      this.prisma.user.updateMany({
        where: { id: userId, deletedAt: null },
        data: {
          deletedAt: now,
          name: '',
          email: null,
          passwordHash: null,
          emailHash: hashEmail(user.email),
          limitsId: limitsIdOf(user),
        },
      }),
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
  async confirmPassword(userId: string, password: string): Promise<ActiveUser> {
    const user = await findActiveUser(this.prisma, userId);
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
