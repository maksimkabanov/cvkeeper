import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { lockCompany, membershipOf } from '../access/membership';
import { renewAnonymousResumes } from '../anonymous-resumes/company-resumes';
import { ManagerRole } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { CompanyDto, CompanyStatusDto } from './companies.dto';

/** Off unless switched on, as companies are not ready for everybody. */
export const companiesEnabled = (env: NodeJS.ProcessEnv = process.env) =>
  env.COMPANIES_ENABLED === 'true';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  async status(userId: string): Promise<CompanyStatusDto> {
    if (!companiesEnabled()) return { enabled: false };
    const membership = await membershipOf(this.prisma, userId);
    if (!membership) return { enabled: true };
    const { id, name } = await this.prisma.organization.findUniqueOrThrow({
      where: { id: membership.organizationId },
    });
    return { enabled: true, company: { id, name, role: membership.role } };
  }

  /**
   * Makes a company the user owns. The account and its profiles belong to it
   * from then on; links to them stay open.
   */
  create({ userId, limitsId }: Account, name: string): Promise<CompanyDto> {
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
      await tx.organization.update({
        where: { id: organizationId },
        data: { name },
      });
      await renewAnonymousResumes(tx, organizationId);
    });
  }
}
