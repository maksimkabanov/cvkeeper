import type { NotificationType, Prisma } from '../generated/client';

/**
 * Tells these users about a profile, and nobody else: what others were told of
 * the same kind is over. Call it under `lockCompany`.
 */
export async function notify(
  tx: Prisma.TransactionClient,
  type: NotificationType,
  profileDataId: string,
  userIds: string[],
): Promise<void> {
  await tx.notification.deleteMany({ where: { type, profileDataId } });
  await tx.notification.createMany({
    data: userIds.map((userId) => ({ userId, type, profileDataId })),
  });
}
