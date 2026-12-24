import type { ManagerRole, Prisma } from '../generated/client';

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
