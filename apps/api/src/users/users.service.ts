import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';

/**
 * Makes storing and deleting the data of one user wait for each other until
 * the transaction ends, so a deletion never misses a record that a parallel
 * request is about to create.
 */
const lockUser = (tx: Prisma.TransactionClient, userId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Call first in a transaction that creates a record of the user: takes the
   * user's lock and stores the user on first use. The still valid access
   * token of a deleted user gets 401.
   */
  async lockActive(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    await lockUser(tx, userId);
    const user = await tx.user.upsert({
      where: { id: userId },
      create: { id: userId },
      update: {},
    });
    if (user.deletedAt) throw new UnauthorizedException('Account is deleted');
  }

  /**
   * Deletes everything the user owns and marks the user deleted. The usage
   * counters stay: a new account of the same email goes on with them. Safe to
   * repeat: the auth service asks again until it gets an answer.
   */
  async deleteUserData(userId: string): Promise<void> {
    const deletedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      await tx.user.upsert({
        where: { id: userId },
        create: { id: userId, deletedAt },
        update: { deletedAt },
      });
      await tx.resumeLink.deleteMany({ where: { createdById: userId } });
      // Resumes first: a profile used by one cannot be deleted
      await tx.resume.deleteMany({ where: { createdById: userId } });
      await tx.profileData.deleteMany({ where: { createdById: userId } });
      await tx.job.deleteMany({ where: { createdById: userId } });
      await tx.userPreferences.deleteMany({ where: { userId } });
    });
  }
}
