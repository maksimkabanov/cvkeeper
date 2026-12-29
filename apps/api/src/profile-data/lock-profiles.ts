import { scopeSql } from '../access/profile-access';
import type { Prisma, ProfileVisibility } from '../generated/client';

/**
 * A save may wait for the other changes of the user, up to a find and replace
 * (`ReplaceTextService`), instead of failing.
 */
export const SAVE_WAIT = { maxWait: 15_000, timeout: 25_000 };

/**
 * Locks many records before they change, always in the same order: two changes
 * of the same records would else wait for each other. Returns those in the scope.
 */
export const lockProfiles = (
  tx: Prisma.TransactionClient,
  scope: Parameters<typeof scopeSql>[0],
  ids: string[],
) =>
  tx.$queryRaw<
    {
      id: string;
      employeeId: string | null;
      visibility: ProfileVisibility;
      updatedAt: Date;
    }[]
  >`SELECT id, "employeeId", visibility, "updatedAt" FROM "ProfileData"
    WHERE ${scopeSql(scope)} AND id = ANY(${ids})
    ORDER BY id FOR NO KEY UPDATE`;
