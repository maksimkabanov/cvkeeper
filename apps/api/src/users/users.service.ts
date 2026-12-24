import {
  ForbiddenException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import type { Prisma } from '../generated/client';
import { lockCompany, membershipOf } from '../access/membership';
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

  /** Refuses (403) an account an admin has stopped from sharing resumes. */
  async assertMayShare(
    tx: Prisma.TransactionClient,
    account: Account,
  ): Promise<void> {
    if (await this.isSharingBlocked(account, tx)) {
      throw new ForbiddenException({
        statusCode: HttpStatus.FORBIDDEN,
        message: 'This account may not share resumes',
        code: 'SHARING_BLOCKED',
      });
    }
  }

  /**
   * A block is kept under the `limitsId` too, so a new account of the email of
   * a deleted one has it as well.
   */
  async isSharingBlocked(
    { userId, limitsId }: Account,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<boolean> {
    const blocked = await db.user.count({
      where: {
        id: { in: [userId, limitsId] },
        sharingBlockedAt: { not: null },
      },
    });
    return blocked > 0;
  }

  /**
   * Stops a user from sharing resumes, or allows it again. The user may have
   * stored nothing here yet. Safe to repeat.
   */
  async setSharingBlocked(userId: string, blocked: boolean): Promise<void> {
    const sharingBlockedAt = blocked ? new Date() : null;
    await this.prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, sharingBlockedAt },
      update: { sharingBlockedAt },
    });
  }

  /**
   * Deletes everything the user owns and marks the user deleted. The owner of a
   * company takes it along with all its profiles; what a manager made for it
   * stays with it, but for links, which show their maker's choice. The usage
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
      const membership = await membershipOf(tx, userId);
      const owned =
        membership?.role === 'OWNER' ? membership.organizationId : undefined;
      // Before the links, as a change of the company locks them in this order
      if (owned) await lockCompany(tx, owned);
      await tx.resumeLink.deleteMany({ where: { createdById: userId } });
      await tx.organizationManager.deleteMany({ where: { userId } });
      if (owned) {
        await tx.profileData.deleteMany({ where: { organizationId: owned } });
        await tx.organization.deleteMany({ where: { id: owned } });
      }
      await tx.profileData.deleteMany({
        where: { createdById: userId, organizationId: null },
      });
      await tx.job.deleteMany({ where: { createdById: userId } });
      await tx.userPreferences.deleteMany({ where: { userId } });
    });
  }
}
