import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ACCOUNT_DELETION_AUDIENCE,
  type CompanyAccountClaims,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { AccountService } from '../account/account.service';
import { InternalApiService } from '../internal-api.service';
import { PrismaService } from '../../prisma.service';
import { activeOrNull, type ActiveUser, lockActiveUser } from '../users';
import { forgottenInvitation, openInvitation } from './company-account';
import { askInvited, stopInApi } from './company-api';
import { CompanyAccountsDto } from './company-accounts.dto';
import { CompanyTurnsService } from './company-turns.service';

/** What the owner of a company does with the accounts of its employees. */
@Injectable()
export class CompanyAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
    private readonly account: AccountService,
    private readonly turns: CompanyTurnsService,
  ) {}

  /** Empty for anybody who owns no company with accounts. */
  async list(ownerId: string): Promise<CompanyAccountsDto> {
    const company = await this.prisma.company.findUnique({
      where: { ownerId },
    });
    if (!company) return { accounts: [], invitations: [] };
    const users = await this.prisma.account.findMany({
      where: { companyId: company.id, deletedAt: null },
    });
    const invitations = await this.prisma.companyInvitation.findMany({
      where: { companyId: company.id, ...openInvitation() },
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
   * Ends every session of the account and lets nobody sign in to it. The api is
   * told first, as it stops the access tokens too: when it does not answer,
   * nothing has changed for the owner, who tries again. An invitation that would
   * let the person in again is cancelled.
   */
  async deactivate(ownerId: string, employeeId: string): Promise<void> {
    const { id, claims } = await this.accountOf(ownerId, employeeId);
    await this.turns.take(ownerId, async ({ tx }) => {
      const user = await lockActiveUser(tx, id);
      if (!user) throw notFound();
      try {
        await stopInApi(this.api, id, claims);
      } catch (error) {
        reportError(error, { operation: 'stop-company-account' });
        throw new ServiceUnavailableException('Try again later');
      }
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
    });
  }

  /** Deletes the account; the api deletes the employee and their profiles. */
  async delete(ownerId: string, employeeId: string): Promise<void> {
    const account = await this.prisma.account.count({ where: { employeeId } });
    if (!account && (await this.deleteUnfinished(ownerId, employeeId))) return;
    const { id } = await this.accountOf(ownerId, employeeId);
    await this.turns.take(ownerId, ({ tx }) =>
      this.account.eraseCompanyAccount(tx, id),
    );
    await this.account.deliverDeletion(id);
  }

  /**
   * An invitation that failed at the last step has left an account in `api`
   * alone, under the id of the employee: `api` would not delete the employee
   * without it. False when the invitation has been accepted meanwhile.
   */
  private deleteUnfinished(
    ownerId: string,
    employeeId: string,
  ): Promise<boolean> {
    return this.turns.take(ownerId, async ({ tx, owner }) => {
      if (!owner) throw notFound();
      if (await tx.account.count({ where: { employeeId } })) return false;
      const { connected } = await askInvited(this.api, ownerId, employeeId);
      if (!connected) throw notFound();
      try {
        await this.api.delete('/internal/user-data', {
          subject: employeeId,
          audience: ACCOUNT_DELETION_AUDIENCE,
        });
      } catch (error) {
        reportError(error, { operation: 'delete-unfinished-account' });
        throw new ServiceUnavailableException('Try again later');
      }
      await tx.companyInvitation.updateMany({
        where: { employeeId },
        data: forgottenInvitation(),
      });
      return true;
    });
  }

  /** The account of an employee of the company the user owns; else 404. */
  private async accountOf(
    ownerId: string,
    employeeId: string,
  ): Promise<{ id: string; claims: CompanyAccountClaims }> {
    const company = await this.prisma.company.findUnique({
      where: { ownerId },
    });
    if (!company) throw notFound();
    const user: ActiveUser | null = activeOrNull(
      await this.prisma.account.findFirst({
        where: { companyId: company.id, employeeId },
      }),
    );
    if (!user) throw notFound();
    return {
      id: user.id,
      claims: { organizationId: company.id, employeeId },
    };
  }
}

const notFound = () =>
  new NotFoundException('The employee has no account in a company of yours');
