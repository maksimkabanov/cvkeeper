import { Injectable } from '@nestjs/common';

import { companyOwnedBy } from '../../companies/company-accounts';
import type { Prisma } from '../../generated/client';
import { UsersService } from '../../users/users.service';
import { forgottenInvitation } from '../company/company-account';
import { hashEmail } from '../email-hash';
import { retireHandles } from './retired-handles';
import { type ActiveUser, asActive, limitsIdOf } from '../users';

/** Of the transaction, as the owner of a company takes all its accounts along. */
export const ERASURE_TIMEOUT_MS = 30 * 1000;

/** Deletes accounts with everything the api keeps of the person. */
@Injectable()
export class AccountErasure {
  constructor(private readonly users: UsersService) {}

  /**
   * Deletes the account, whose row the transaction has locked: its name, email,
   * password, sessions, requests for plans, what it wrote to us and all data of
   * the user go, and every code stops working. The row stays, marked deleted,
   * with an HMAC of the email, so a new account of that email keeps the limits
   * already used (`SignInService.register`). The codes and the emptied feedback
   * stay until the cleanup, as the daily limits count them. The owner of a
   * company takes it and the accounts of its employees along. `keepHash: false`
   * is for a deletion made again, as the hash may be kept for 30 days only.
   */
  async erase(
    tx: Prisma.TransactionClient,
    account: ActiveUser,
    { keepHash = true } = {},
  ): Promise<void> {
    // Whoever adds an account to the company locks the row of its owner too, so
    // none is left behind
    const companyId = await companyOwnedBy(tx, account.id);
    const others = companyId ? await this.lockAccountsOf(tx, companyId) : [];
    await this.eraseAccounts(tx, [...others, account], keepHash);
    if (companyId) {
      await tx.companyInvitation.updateMany({
        where: { companyId },
        data: forgottenInvitation(),
      });
    }
    const userId = { in: [...others, account].map(({ id }) => id) };
    const handles = await tx.handle.findMany({
      where: {
        OR: [{ userId }, ...(companyId ? [{ organizationId: companyId }] : [])],
      },
    });
    // Its locks come after those of the accounts everywhere
    await this.users.deleteUserData(tx, account.id);
    await retireHandles(
      tx,
      handles.map(({ name }) => name),
    );
  }

  /** The accounts that go with their company when its owner's does. */
  private async lockAccountsOf(
    tx: Prisma.TransactionClient,
    companyId: string,
  ): Promise<ActiveUser[]> {
    await tx.$queryRaw`SELECT "id" FROM "Account" WHERE "companyId" = ${companyId} ORDER BY "id" FOR UPDATE`;
    const accounts = await tx.account.findMany({
      where: { companyId, deletedAt: null },
    });
    return accounts.map(asActive);
  }

  /** A company may have hundreds, so only the row itself takes a query of its own. */
  private async eraseAccounts(
    tx: Prisma.TransactionClient,
    accounts: ActiveUser[],
    keepHash: boolean,
  ): Promise<void> {
    const now = new Date();
    for (const { id, email, limitsId } of accounts) {
      await tx.account.update({
        where: { id },
        data: {
          deletedAt: now,
          name: '',
          email: null,
          passwordHash: null,
          googleSub: null,
          emailHash: keepHash ? hashEmail(email) : null,
          limitsId: limitsIdOf({ id, limitsId }),
          companyId: null,
          employeeId: null,
          features: [],
        },
      });
    }
    // The daily limits still count the rows of invitations
    const employeeIds = accounts.flatMap(({ employeeId }) => employeeId ?? []);
    await tx.companyInvitation.updateMany({
      where: { employeeId: { in: employeeIds } },
      data: forgottenInvitation(),
    });
    const userId = { in: accounts.map(({ id }) => id) };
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
}
