import { Injectable, NotFoundException } from '@nestjs/common';
import type { CompanyAccountOrder } from '@repo/common-auth';
import { lockCompany } from '../access/membership';
import { ManagerRole } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { lockUser } from '../users/users.service';

/** The accounts of employees, which `auth` makes, stops and deletes. */
@Injectable()
export class CompanyAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  /** What an invitation of the owner to the employee names; else 404. */
  async invited(ownerId: string, employeeId: string) {
    const employee = await this.prisma.employee.findFirst({
      where: {
        id: employeeId,
        organization: {
          managers: { some: { userId: ownerId, role: ManagerRole.OWNER } },
        },
      },
      select: { fullName: true, userId: true, organization: true },
    });
    if (!employee) throw new NotFoundException();
    const { fullName, userId, organization } = employee;
    return {
      organizationId: organization.id,
      companyName: organization.name,
      fullName,
      // `auth` may have failed to make its part of the account
      connected: userId !== null,
    };
  }

  /**
   * Connects the account with its employee and company. 404 when either is gone,
   * or the employee has another account. Safe to repeat.
   */
  async open({
    userId,
    organizationId,
    employeeId,
  }: CompanyAccountOrder): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      await lockCompany(tx, organizationId);
      const employee = await tx.employee.findFirst({
        where: {
          id: employeeId,
          organizationId,
          OR: [{ userId: null }, { userId }],
        },
      });
      const user = await tx.user.findUnique({ where: { id: userId } });
      const another =
        user?.organizationId && user.organizationId !== organizationId;
      if (!employee || user?.deletedAt || another) {
        throw new NotFoundException();
      }
      await tx.user.upsert({
        where: { id: userId },
        create: { id: userId, organizationId },
        update: { organizationId, deactivatedAt: null },
      });
      await tx.employee.update({
        where: { id: employeeId },
        data: { userId },
      });
    });
  }

  /**
   * The person sees no profile and adds nothing any more. They stop being a manager: an
   * account let in again starts without it. Safe to repeat.
   */
  async stop({ userId, organizationId }: CompanyAccountOrder): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      await lockCompany(tx, organizationId);
      const { count } = await tx.user.updateMany({
        where: { id: userId, organizationId },
        data: { deactivatedAt: new Date() },
      });
      // Never connected: there is nothing to stop
      if (count === 0) return;
      await tx.organizationManager.deleteMany({
        where: { userId, role: ManagerRole.MANAGER },
      });
    });
  }
}
