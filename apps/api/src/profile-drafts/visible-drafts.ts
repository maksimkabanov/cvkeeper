import type { Membership } from '../access/membership';
import { DraftStatus, type Prisma } from '../generated/client';

/** Drafts of the employee, whatever became of them. */
export const ownDrafts = (userId: string, { organizationId }: Membership) => ({
  organizationId,
  employee: { userId },
});

/**
 * The one place that knows whose drafts an account of a company sees: a manager
 * those sent to the company and any they started before they were one, everybody
 * else their own, a stopped one none.
 */
export function visibleDrafts(
  userId: string,
  membership: Membership,
): Prisma.ProfileDraftWhereInput {
  const { organizationId, role, stopped } = membership;
  if (role) {
    const { PENDING } = DraftStatus;
    return {
      organizationId,
      OR: [{ status: PENDING }, { employee: { userId } }],
    };
  }
  return stopped ? { id: { in: [] } } : ownDrafts(userId, membership);
}
