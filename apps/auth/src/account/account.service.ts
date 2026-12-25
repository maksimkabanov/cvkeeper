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
  lockCompanyOf,
} from '../users';
import { AccountDeliveryService } from './account-delivery.service';

/** Of the transaction, as the owner of a company takes all its accounts along. */
const DELETION_TIMEOUT_MS = 30 * 1000;

/** What is left of an invitation once its company or account is deleted. */
const forgottenInvitation = () => ({
  companyName: '',
  name: '',
  email: '',
  revokedAt: new Date(),
});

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
   * asked afterwards, until it confirms. The owner of a company takes the accounts
   * of its employees along.
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.confirmPassword(userId, password);
    assertOwnAccount(user);

    const deleted = await this.prisma.$transaction(
      async (tx) => {
        const owner = await this.lockChecked(tx, user);
        const accounts = [...(await this.lockAccountsOf(tx, owner.id)), owner];
        await this.erase(tx, accounts);
        const company = await tx.company.findUnique({
          where: { ownerId: owner.id },
        });
        if (company) {
          await tx.companyInvitation.updateMany({
            where: { companyId: company.id },
            data: forgottenInvitation(),
          });
        }
        await tx.company.deleteMany({ where: { ownerId: owner.id } });
        return accounts;
      },
      { timeout: DELETION_TIMEOUT_MS },
    );

    // Not awaited: the accounts are gone whether or not the api answers now
    void this.deliverAll(deleted);
  }

  /**
   * Deletes an account of a company for its owner. Waits for the api, if it
   * answers, so that the list of employees shows it.
   */
  async deleteCompanyAccount(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await lockActiveUser(tx, userId);
      // Deleted by a parallel request, which has left the order
      if (user) await this.erase(tx, [user]);
    });
    await this.delivery.deliver(userId);
  }

  /** The accounts that go with their company when its owner's does. */
  private async lockAccountsOf(
    tx: Prisma.TransactionClient,
    ownerId: string,
  ): Promise<ActiveUser[]> {
    // Whoever adds an account to the company locks this row too
    const company = await lockCompanyOf(tx, ownerId);
    if (!company) return [];
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "companyId" = ${company.id} ORDER BY "id" FOR UPDATE`;
    const accounts = await tx.user.findMany({
      where: { companyId: company.id, deletedAt: null },
    });
    return accounts.map(asActive);
  }

  /**
   * What `deleteAccount` does with each account, once its row is locked. A
   * company may have hundreds, so only the row itself takes a query of its own.
   */
  private async erase(
    tx: Prisma.TransactionClient,
    users: ActiveUser[],
  ): Promise<void> {
    const now = new Date();
    for (const { id, email, limitsId } of users) {
      await tx.user.update({
        where: { id },
        data: {
          deletedAt: now,
          name: '',
          email: null,
          passwordHash: null,
          emailHash: hashEmail(email),
          limitsId: limitsIdOf({ id, limitsId }),
          companyId: null,
          employeeId: null,
        },
      });
    }
    // The daily limits still count the rows of invitations
    const employeeIds = users.flatMap(({ employeeId }) => employeeId ?? []);
    await tx.companyInvitation.updateMany({
      where: { employeeId: { in: employeeIds } },
      data: forgottenInvitation(),
    });
    const ids = users.map(({ id }) => id);
    const userId = { in: ids };
    await tx.accountDeletion.createMany({
      data: ids.map((id) => ({ userId: id })),
    });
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
  }

  private async deliverAll(users: ActiveUser[]): Promise<void> {
    for (const { id } of users) await this.delivery.deliver(id);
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
