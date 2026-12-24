import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  COMPANY_ACCOUNT_AUDIENCE,
  type CompanyAccountClaims,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { AccountService } from '../account/account.service';
import { InternalApiService } from '../internal-api.service';
import { PrismaService } from '../prisma.service';
import { activeOrNull, type ActiveUser, lockActiveUser } from '../users';
import { CompanyAccountDto } from './company-accounts.dto';

/** What the owner of a company does with the accounts of its employees. */
@Injectable()
export class CompanyAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
    private readonly account: AccountService,
  ) {}

  /** Empty for anybody who owns no company with accounts. */
  async list(ownerId: string): Promise<CompanyAccountDto[]> {
    const company = await this.prisma.company.findUnique({
      where: { ownerId },
    });
    if (!company) return [];
    const users = await this.prisma.user.findMany({
      where: { companyId: company.id, deletedAt: null },
    });
    return users.flatMap(({ employeeId, email, deactivatedAt }) =>
      employeeId && email
        ? [{ employeeId, email, active: deactivatedAt === null }]
        : [],
    );
  }

  /**
   * Ends every session of the account and lets nobody sign in to it. The api is
   * told first, as it stops the access tokens too: when it does not answer,
   * nothing has changed for the owner, who tries again.
   */
  async deactivate(ownerId: string, employeeId: string): Promise<void> {
    const { id, claims } = await this.accountOf(ownerId, employeeId);
    try {
      await this.api.delete(
        '/internal/company-account',
        { subject: id, audience: COMPANY_ACCOUNT_AUDIENCE },
        claims,
      );
    } catch (error) {
      reportError(error, { operation: 'stop-company-account' });
      throw new ServiceUnavailableException('Try again later');
    }
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const user = await lockActiveUser(tx, id);
      if (!user) throw notFound();
      if (!user.deactivatedAt) {
        await tx.user.update({ where: { id }, data: { deactivatedAt: now } });
      }
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: now },
      });
    });
  }

  /** Deletes the account; the api deletes the employee and their profiles. */
  async delete(ownerId: string, employeeId: string): Promise<void> {
    const { id } = await this.accountOf(ownerId, employeeId);
    await this.account.deleteCompanyAccount(id);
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
      await this.prisma.user.findFirst({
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
