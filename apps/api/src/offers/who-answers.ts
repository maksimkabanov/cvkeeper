import type { Prisma } from '../generated/client';

/** What tells who answers for an offer: its maker and the owner of the company. */
export const WHO_ANSWERS = {
  createdById: true,
  organization: {
    select: {
      limitsId: true,
      managers: { where: { role: 'OWNER' }, select: { userId: true } },
    },
  },
} satisfies Prisma.OfferSelect;

/**
 * Ids to look for with `UsersService.blockedAmong`: the offer opens for nobody
 * when an admin stopped one of them from sharing. The `limitsId` finds a block of
 * a deleted account of the owner.
 */
export const whoAnswers = ({
  createdById,
  organization: { limitsId, managers },
}: Prisma.OfferGetPayload<{ select: typeof WHO_ANSWERS }>): string[] => [
  createdById,
  limitsId,
  ...managers.map(({ userId }) => userId),
];
