import { ForbiddenException } from '@nestjs/common';
import { ManagerRole, type Prisma } from '../generated/client';

/** The company of an account; without a `role` it may not manage it. */
export type Membership = {
  organizationId: string;
  /** Under which `UsageCounter.userId` the uses of the company count. */
  limitsId: string;
  role?: ManagerRole;
  /** The company has stopped the account, which is no manager then. */
  stopped: boolean;
};

/** Undefined for an individual. In a transaction pass it as `db`. */
export async function membershipOf(
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<Membership | undefined> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      deactivatedAt: true,
      organization: { select: { id: true, limitsId: true } },
      manager: { select: { role: true } },
    },
  });
  if (!user?.organization) return undefined;
  const { organization, manager, deactivatedAt } = user;
  return {
    organizationId: organization.id,
    limitsId: organization.limitsId,
    stopped: deactivatedAt !== null,
    ...(manager && { role: manager.role }),
  };
}

/** Refuses (403) an account of a company what so far only individuals have. */
export async function assertIndividual(
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<void> {
  if (await membershipOf(db, userId)) {
    throw new ForbiddenException('Accounts of companies do not have this yet');
  }
}

/**
 * Makes adding a record to a company and deleting the company wait for each
 * other until the transaction ends. Take it after the lock of the user, and read
 * the membership again after it.
 */
export const lockCompany = (
  tx: Prisma.TransactionClient,
  organizationId: string,
) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`company:${organizationId}`}, 0))`;

/** The company the user manages, and whether they own it; 403 for anybody else. */
export async function managerOf(
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<{ organizationId: string; owns: boolean }> {
  const membership = await membershipOf(db, userId);
  if (!membership?.role) {
    throw new ForbiddenException('Only managers of a company may do this');
  }
  const { organizationId, role } = membership;
  return { organizationId, owns: role === ManagerRole.OWNER };
}

/** The company the user manages; 403 for anybody else. */
export const managedBy = async (
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<string> => (await managerOf(db, userId)).organizationId;

/** `managedBy`, true until the transaction ends. */
export async function lockManaged(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<string> {
  await lockCompany(tx, await managedBy(tx, userId));
  // The company may have been deleted during the wait
  return managedBy(tx, userId);
}
