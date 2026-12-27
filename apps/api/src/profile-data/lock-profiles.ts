import { scopeSql } from '../access/profile-access';
import type { Prisma, ProfileVisibility } from '../generated/client';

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
