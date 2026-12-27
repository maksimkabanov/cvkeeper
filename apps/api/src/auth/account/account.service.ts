import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import {
  assertNotDeactivated,
  assertOwnAccount,
} from '../company/company-account';
import { EmailCodePurpose } from '../email-codes/email-code.service';
import { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma.service';
import { TokenService } from '../tokens/token.service';
import { AuthSession } from '../types';
import { ActiveUser, asActive, findActiveUser, lockActiveUser } from '../users';
import { AccountErasure, ERASURE_TIMEOUT_MS } from './account-erasure.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly erasure: AccountErasure,
    private readonly tokens: TokenService,
  ) {}

  /** Deletes the account with everything of the person, see `AccountErasure`. */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.confirmPassword(userId, password);
    assertOwnAccount(user);
    await this.prisma.$transaction(
      async (tx) => this.erasure.erase(tx, await this.lockChecked(tx, user)),
      { timeout: ERASURE_TIMEOUT_MS },
    );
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
    const passwordHash = await bcrypt.hash(newPassword, 10);
    return this.changeProof(user, { passwordHash }, refreshToken);
  }

  /**
   * The account of Google no longer opens this one, as when it belongs to a job
   * the person has left. Its mailbox still does while it is the email of the account.
   */
  async disconnectGoogle(
    userId: string,
    password: string,
    refreshToken?: string,
  ): Promise<AuthSession> {
    const user = await this.confirmPassword(userId, password);
    return this.changeProof(user, { googleSub: null }, refreshToken);
  }

  /** Changes what proves who the user is, and ends every session but that of the device that asked. */
  private async changeProof(
    user: ActiveUser,
    data: { passwordHash: string } | { googleSub: null },
    refreshToken?: string,
  ): Promise<AuthSession> {
    const userId = user.id;
    const persistent = await this.tokens.isPersistent(userId, refreshToken);
    const now = new Date();
    const changed = await this.prisma.$transaction(async (tx) => {
      await this.lockChecked(tx, user);
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      // An email change asked for before, maybe by somebody else, must not go through
      await tx.emailCode.updateMany({
        where: {
          userId,
          purpose: EmailCodePurpose.CHANGE_EMAIL,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });
      return tx.account.update({
        where: { id: userId },
        data,
      });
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
    assertNotDeactivated(user);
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
