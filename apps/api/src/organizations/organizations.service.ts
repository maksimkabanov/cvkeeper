import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';

export const PERSONAL_ORGANIZATION_NAME = 'Personal';

/** Prisma's error code for a violated unique constraint. */
const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'P2002';

/**
 * Makes creating and deleting the data of one user wait for each other until
 * the transaction ends, so a deletion never misses an organization that a
 * parallel request is about to create.
 */
const lockUser = (tx: Prisma.TransactionClient, userId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns the user's personal organization, creating it (with the user as
   * its owner) on first use. Safe to call concurrently: `personalOwnerId` is
   * unique, so a parallel request that loses the race reads the winner's row.
   * The still valid access token of a deleted user gets 401.
   */
  async ensurePersonal(userId: string) {
    const existing = await this.prisma.organization.findUnique({
      where: { personalOwnerId: userId },
    });
    if (existing) return existing;

    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockUser(tx, userId);
        const deleted = await tx.deletedUser.findUnique({ where: { userId } });
        if (deleted) throw new UnauthorizedException('Account is deleted');

        return tx.organization.create({
          data: {
            name: PERSONAL_ORGANIZATION_NAME,
            type: 'PERSONAL',
            personalOwnerId: userId,
            memberships: { create: { userId, role: 'OWNER' } },
          },
        });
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

  /**
   * Deletes the user's personal organization with everything in it and their
   * memberships in companies; what a company owns stays with the company.
   * Safe to repeat: the auth service asks again until it gets an answer.
   */
  async deleteUserData(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      await tx.deletedUser.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });
      await tx.organization.deleteMany({ where: { personalOwnerId: userId } });
      await tx.membership.deleteMany({ where: { userId } });
    });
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
