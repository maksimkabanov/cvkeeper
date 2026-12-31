import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { lockCompany, membershipOf } from '../access/membership';
import { renewResumes } from '../anonymous-resumes/company-resumes';
import { Entitlements } from '../entitlements/entitlements.service';
import { ManagerRole } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { companiesEnabled, companiesOpenTo } from './companies-enabled';
import { CompanyDto, CompanyStatusDto } from './companies.dto';
import { renewLinksWithLevels } from '../skills/levels-in-links';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
  ) {}

  async status(account: Account): Promise<CompanyStatusDto> {
    if (!companiesEnabled()) return { enabled: false };
    const membership = await membershipOf(this.prisma, account.userId);
    if (!membership) return { enabled: await this.mayCreate(account) };
    const { id, name } = await this.prisma.organization.findUniqueOrThrow({
      where: { id: membership.organizationId },
    });
    return { enabled: true, company: { id, name, role: membership.role } };
  }

  private async mayCreate(account: Account): Promise<boolean> {
    const openTo = companiesOpenTo();
    if (openTo !== 'invited') return openTo === 'everybody';
    return this.entitlements.holdsCompanyPlan(account);
  }

  /**
   * Makes a company the user owns. The account and its profiles belong to it
   * from then on; links to them stay open.
   */
  async create(account: Account, name: string): Promise<CompanyDto> {
    const { userId, limitsId } = account;
    if (!(await this.mayCreate(account))) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      // Also keeps a profile added at this moment from being left behind
      await this.users.lockActive(tx, userId);
      if (await membershipOf(tx, userId)) {
        throw new ConflictException('The account belongs to a company already');
      }
      const role = ManagerRole.OWNER;
      const { id: organizationId } = await tx.organization.create({
        data: { name, limitsId },
      });
      await tx.user.update({ where: { id: userId }, data: { organizationId } });
      await tx.organizationManager.create({
        data: { userId, organizationId, role },
      });
      // In SQL, as Prisma would move the profiles to the top of the list
      await tx.$executeRaw`
        UPDATE "ProfileData" SET "organizationId" = ${organizationId}
        WHERE "createdById" = ${userId}`;
      await tx.photo.updateMany({
        where: { userId },
        data: { userId: null, organizationId },
      });
      // Resumes of a company show no levels
      await renewLinksWithLevels(tx, userId);
      return { id: organizationId, name, role };
    });
  }

  async rename(userId: string, name: string): Promise<void> {
    const membership = await membershipOf(this.prisma, userId);
    if (membership?.role !== ManagerRole.OWNER) {
      throw new ForbiddenException('Only the owner may rename the company');
    }
    const { organizationId } = membership;
    await this.prisma.$transaction(async (tx) => {
      await lockCompany(tx, organizationId);
      const { brand } = await tx.organization.update({
        where: { id: organizationId },
        data: { name },
        select: { brand: { select: { onNamedResumes: true } } },
      });
      const which = brand?.onNamedResumes ? 'all' : 'anonymous';
      await renewResumes(tx, organizationId, which);
    });
  }
}
