import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { EmailCodePurpose } from '../email-codes/email-code.service';
import { hashEmail } from '../email-hash';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { TokenService } from '../tokens/token.service';
import { AuthSession } from '../types';
import {
  ActiveUser,
  asActive,
  findActiveUser,
  limitsIdOf,
  lockActiveUser,
} from '../users';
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

    await this.prisma.$transaction(async (tx) => {
      const { email, limitsId, id } = await this.lockChecked(tx, user);
      await tx.user.update({
        where: { id },
        data: {
          deletedAt: now,
          name: '',
          email: null,
          passwordHash: null,
          emailHash: hashEmail(email),
          limitsId: limitsIdOf({ id, limitsId }),
        },
      });
      await tx.accountDeletion.create({ data: { userId } });
      await tx.refreshToken.deleteMany({ where: { userId } });
      await tx.planRequest.deleteMany({ where: { userId } });
      await tx.feedback.updateMany({
        where: { userId },
        data: { text: null, page: '', browser: '', viewport: '' },
      });
      await tx.emailCode.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });
      // The address an email change was asked for
      await tx.emailCode.updateMany({
        where: { userId, newEmail: { not: null } },
        data: { newEmail: null },
      });
    });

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
    const now = new Date();
    const changed = await this.prisma.$transaction(async (tx) => {
      await this.lockChecked(tx, user);
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      // An email change asked for with the old password must not go through
      await tx.emailCode.updateMany({
        where: {
          userId,
          purpose: EmailCodePurpose.CHANGE_EMAIL,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });
      return tx.user.update({ where: { id: userId }, data: { passwordHash } });
    });
    return this.tokens.createSession(asActive(changed), persistent);
  }

  /**
   * Locks the user whose password was checked. A parallel request may have
   * deleted the account or changed the password since.
   */
  private async lockChecked(tx: Prisma.TransactionClient, checked: ActiveUser) {
    const user = await lockActiveUser(tx, checked.id);
    if (!user) throw new UnauthorizedException('User not found');
    if (user.passwordHash !== checked.passwordHash) {
      throw new ForbiddenException('Wrong password');
    }
    return user;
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
