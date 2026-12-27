import { Injectable, NotFoundException } from '@nestjs/common';

import {
  companyOwnedBy,
  stopEmployeeAccount,
} from '../../companies/company-accounts';
import type { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma.service';
import { AccountErasure } from '../account/account-erasure.service';
import { type ActiveUser, lockActiveUser } from '../users';
import { COMPANY_WAIT, openInvitation } from './company-account';
import { CompanyAccountsDto } from './company-accounts.dto';

/** What the owner of a company does with the accounts of its employees. */
@Injectable()
export class CompanyAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly erasure: AccountErasure,
  ) {}

  /** Empty for anybody who owns no company. */
  async list(ownerId: string): Promise<CompanyAccountsDto> {
    const companyId = await companyOwnedBy(this.prisma, ownerId);
    if (!companyId) return { accounts: [], invitations: [] };
    const users = await this.prisma.account.findMany({
      where: { companyId, deletedAt: null },
    });
    const invitations = await this.prisma.companyInvitation.findMany({
      where: { companyId, ...openInvitation() },
      select: { employeeId: true, email: true, expiresAt: true },
    });
    return {
      accounts: users.flatMap(({ employeeId, email, deactivatedAt }) =>
        employeeId && email
          ? [{ employeeId, email, active: deactivatedAt === null }]
          : [],
      ),
      invitations,
    };
  }

  /**
   * Ends every session of the account, stops its access tokens and lets nobody
   * sign in to it. An invitation that would let the person in again is cancelled.
   */
  async deactivate(ownerId: string, employeeId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await this.lockAccountOf(tx, ownerId, employeeId);
      const { id, companyId } = user;
      const now = new Date();
      if (!user.deactivatedAt) {
        await tx.account.update({
          where: { id },
          data: { deactivatedAt: now },
        });
      }
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.companyInvitation.updateMany({
        where: { employeeId, ...openInvitation() },
        data: { revokedAt: now },
      });
      await stopEmployeeAccount(tx, { userId: id, organizationId: companyId });
    }, COMPANY_WAIT);
  }

  /** Deletes the account with the employee and their profiles. */
  async delete(ownerId: string, employeeId: string): Promise<void> {
    await this.prisma.$transaction(
      async (tx) =>
        this.erasure.erase(
          tx,
          await this.lockAccountOf(tx, ownerId, employeeId),
        ),
      COMPANY_WAIT,
    );
  }

  /**
   * The account of an employee of the company the user owns, locked after that
   * of the owner; else 404.
   */
  private async lockAccountOf(
    tx: Prisma.TransactionClient,
    ownerId: string,
    employeeId: string,
  ): Promise<ActiveUser & { companyId: string }> {
    const owner = await lockActiveUser(tx, ownerId);
    const companyId = owner && (await companyOwnedBy(tx, ownerId));
    const found =
      companyId &&
      (await tx.account.findFirst({
        where: { companyId, employeeId, deletedAt: null },
        select: { id: true },
      }));
    const user = found && (await lockActiveUser(tx, found.id));
    if (!user) {
      throw new NotFoundException(
        'The employee has no account in a company of yours',
      );
    }
    return { ...user, companyId };
  }
}
