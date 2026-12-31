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
export const lockUser = (tx: Prisma.TransactionClient, userId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Call first in a transaction that creates a record of the user: takes the
   * user's lock and stores the user on first use. The still valid access
   * token of a deleted or deactivated user gets 401. `evenStopped` is for what
   * others do with the records of a deactivated one, which stay.
   */
  async lockActive(
    tx: Prisma.TransactionClient,
    userId: string,
    { evenStopped = false } = {},
  ): Promise<void> {
    await lockUser(tx, userId);
    const user = await tx.user.upsert({
      where: { id: userId },
      create: { id: userId },
      update: {},
    });
    if (user.deletedAt) throw new UnauthorizedException('Account is deleted');
    if (user.deactivatedAt && !evenStopped) {
      throw new UnauthorizedException('Account is deactivated');
    }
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
    return (await this.blockedAmong([userId, limitsId], db)).size > 0;
  }

  /** Those of the ids that an admin has stopped from sharing resumes. */
  async blockedAmong(
    ids: string[],
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<ReadonlySet<string>> {
    const blocked = await db.user.findMany({
      where: { id: { in: ids }, sharingBlockedAt: { not: null } },
      select: { id: true },
    });
    return new Set(blocked.map(({ id }) => id));
  }

  /**
   * Stops a user from sharing resumes, or allows it again. The user may have
   * stored nothing here yet. Safe to repeat.
   */
  async setSharingBlocked(
    userId: string,
    blocked: boolean,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<void> {
    const sharingBlockedAt = blocked ? new Date() : null;
    await db.user.upsert({
      where: { id: userId },
      create: { id: userId, sharingBlockedAt },
      update: { sharingBlockedAt },
    });
  }

  /**
   * Deletes everything the user owns and marks the user deleted, in the
   * transaction that deletes the account (`AccountErasure`). The owner of a
   * company takes it along with all its profiles and users. An employee goes
   * with the profiles of them; what a manager made of others stays with the
   * company, but for links, which show their maker's choice. The usage counters
   * stay: a new account of the same email goes on with them. Safe to repeat.
   */
  async deleteUserData(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const deletedAt = new Date();
    await lockUser(tx, userId);
    await tx.user.upsert({
      where: { id: userId },
      create: { id: userId, deletedAt },
      update: { deletedAt },
    });
    const membership = await membershipOf(tx, userId);
    const owned =
      membership?.role === 'OWNER' ? membership.organizationId : undefined;
    // Each before the company, the order in which their own requests lock
    if (owned) await this.lockColleagues(tx, owned, userId);
    // Before any row, as those who delete an employee with links do
    if (membership) await lockCompany(tx, membership.organizationId);
    // Read under the lock of the company: an account may have been opened before it
    const colleagues = owned
      ? await tx.user.findMany({
          where: { organizationId: owned, id: { not: userId } },
          select: { id: true },
        })
      : [];
    const gone = { in: [userId, ...colleagues.map(({ id }) => id)] };
    await tx.resumeLink.deleteMany({ where: { createdById: gone } });
    await tx.handle.deleteMany({ where: { userId: gone } });
    await tx.organizationManager.deleteMany({ where: { userId: gone } });
    // With the profiles of them and the links to these
    await tx.employee.deleteMany({ where: { userId: gone } });
    if (owned) {
      await tx.user.updateMany({
        where: { id: gone, deletedAt: null },
        data: { deletedAt },
      });
      await tx.profileData.deleteMany({ where: { organizationId: owned } });
      await tx.organization.deleteMany({ where: { id: owned } });
    }
    await tx.profileData.deleteMany({
      where: { createdById: gone, organizationId: null },
    });
    await tx.photo.deleteMany({ where: { userId: gone } });
    // Files for the company stay with it, or have just gone with it
    await tx.job.deleteMany({
      where: { createdById: gone, organizationId: null },
    });
    // After the jobs, the order in which a job that ends locks both
    await tx.vacancy.deleteMany({ where: { userId: gone } });
    await tx.userPreferences.deleteMany({ where: { userId: gone } });
    // With what is in the groups
    await tx.skillGroup.deleteMany({ where: { userId: gone } });
    await tx.personSkill.deleteMany({ where: { userId: gone } });
    await tx.experience.deleteMany({ where: { userId: gone } });
    // What is left after the profiles took theirs; last, as those who delete
    // a profile lock it first
    await tx.profileRevision.deleteMany({ where: { authorUserId: gone } });
    await tx.notification.deleteMany({ where: { userId: gone } });
  }

  /** Locks every other user of the company, always in the same order. */
  private async lockColleagues(
    tx: Prisma.TransactionClient,
    organizationId: string,
    ownerId: string,
  ): Promise<void> {
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(hashtextextended(id, 0)) FROM (
        SELECT id FROM "User"
        WHERE "organizationId" = ${organizationId} AND id <> ${ownerId}
        ORDER BY id OFFSET 0) AS colleagues`;
  }
}
