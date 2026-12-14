import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

export const PERSONAL_ORGANIZATION_NAME = 'Personal';

/** Prisma's error code for a violated unique constraint. */
const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'P2002';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns the user's personal organization, creating it (with the user as
   * its owner) on first use. Safe to call concurrently: `personalOwnerId` is
   * unique, so a parallel request that loses the race reads the winner's row.
   */
  async ensurePersonal(userId: string) {
    const existing = await this.prisma.organization.findUnique({
      where: { personalOwnerId: userId },
    });
    if (existing) return existing;

    try {
      return await this.prisma.organization.create({
        data: {
          name: PERSONAL_ORGANIZATION_NAME,
          type: 'PERSONAL',
          personalOwnerId: userId,
          memberships: { create: { userId, role: 'OWNER' } },
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        return this.prisma.organization.findUniqueOrThrow({
          where: { personalOwnerId: userId },
        });
      }
      throw error;
    }
  }

  /** Organizations the user belongs to, with the user's role in each. */
  async listForUser(userId: string) {
    await this.ensurePersonal(userId);

    const memberships = await this.prisma.membership.findMany({
      where: { userId },
      select: {
        role: true,
        organization: { select: { id: true, name: true, type: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return memberships.map(({ organization, role }) => ({
      id: organization.id,
      name: organization.name,
      type: organization.type,
      role,
    }));
  }

  findMembership(orgId: string, userId: string) {
    return this.prisma.membership.findUnique({
      where: { orgId_userId: { orgId, userId } },
    });
  }
}
