import {
  NotificationType,
  ProfileVisibility,
  type Prisma,
} from '../generated/client';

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

/**
 * Tells the employees of these profiles that the company has shared or changed
 * them. Only who sees the profile is told, and not of what they did themselves.
 * Call it under `lockCompany`, after the change.
 */
export async function tellEmployees(
  tx: Prisma.TransactionClient,
  type: 'PROFILE_SHARED' | 'PROFILE_CHANGED',
  profileIds: string[],
  byUserId: string,
): Promise<void> {
  const profiles = await tx.profileData.findMany({
    where: {
      id: { in: profileIds },
      visibility: ProfileVisibility.SHARED_WITH_EMPLOYEE,
      employee: { userId: { not: null } },
    },
    select: { id: true, employee: { select: { userId: true } } },
  });
  const told = profiles.flatMap(({ id, employee }) =>
    employee?.userId && employee.userId !== byUserId
      ? [{ userId: employee.userId, type, profileDataId: id }]
      : [],
  );
  const { PROFILE_SHARED, PROFILE_CHANGED } = NotificationType;
  await tx.notification.deleteMany({
    where: {
      profileDataId: { in: told.map(({ profileDataId }) => profileDataId) },
      // A profile shared anew is new as a whole, whatever was changed before
      type: type === PROFILE_SHARED ? { in: [type, PROFILE_CHANGED] } : type,
    },
  });
  await tx.notification.createMany({ data: told });
}

/** `notify` about a draft of a profile, see src/profile-drafts. */
export async function notifyOfDraft(
  tx: Prisma.TransactionClient,
  type: 'DRAFT_SENT' | 'DRAFT_REJECTED',
  draftId: string,
  userIds: string[],
): Promise<void> {
  await tx.notification.deleteMany({ where: { type, draftId } });
  await tx.notification.createMany({
    data: userIds.map((userId) => ({ userId, type, draftId })),
  });
}
