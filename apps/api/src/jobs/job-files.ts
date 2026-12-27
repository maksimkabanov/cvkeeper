import { Logger } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { Prisma } from '../generated/client';
import type { PrismaService } from '../prisma.service';

const MB = 1024 * 1024;

/**
 * What the files of all jobs may take in the database together. The disk also
 * holds the images, the backups and the same table of staging.
 */
export const ALL_FILES_MAX_BYTES = 5 * 1024 * MB;

/** The same for one owner, so that nobody pushes out the files of the others. */
export const OWNER_FILES_MAX_BYTES = 100 * MB;

/** The same for the owner of a company, who has the PDFs of all its offers. */
export const COMPANY_FILES_MAX_BYTES = 300 * MB;

/** Long enough to fetch a PDF after hearing that it is there. */
export const JUST_USED_SECONDS = 5 * 60;

/**
 * Called before a file is stored: deletes finished PDFs until the new file
 * fits under both limits: those of users first, as printing one for the readers
 * of a link again takes from a limit they cannot help, and of each kind those
 * not used for the longest time. A PDF can be
 * printed again; an upload cannot, nor can a job that waits or runs.
 *
 * The file is stored even when nothing is left to delete: nobody is told to come
 * back later. What cannot be deleted is bounded elsewhere: a user has one upload
 * at a time, all of them together `SERVICE_READS` a day, a company what
 * `src/resume-uploads` allows.
 *
 * Never rejects: a finished PDF must not be lost because old ones could not be
 * deleted.
 *
 * A statement of its own, not part of the transaction that stores the file, so
 * it holds no locks another queue may wait for. Files stored at the same moment
 * may therefore pass a limit by their size, until the next one is stored.
 */
export async function makeRoom(
  prisma: PrismaService,
  /** Null for a file of a company, whose files `UploadsService` limits. */
  ownerId: string | null,
  bytes: number,
  limits?: { owner: number; all: number },
): Promise<void> {
  try {
    if (ownerId !== null) {
      // What a manager sent for the company is not theirs
      const ofOwner = Prisma.sql`"createdById" = ${ownerId} AND "organizationId" IS NULL`;
      const owner = limits?.owner ?? (await ownerLimit(prisma, ownerId));
      await deleteUnused(prisma, ofOwner, owner - bytes);
    }
    const all = limits?.all ?? ALL_FILES_MAX_BYTES;
    await deleteUnused(prisma, Prisma.sql`TRUE`, all - bytes);
  } catch (error) {
    new Logger(makeRoom.name).error('Could not delete unused PDFs', error);
    reportError(error, { operation: 'make-room-for-files' });
  }
}

async function ownerLimit(
  prisma: PrismaService,
  userId: string,
): Promise<number> {
  const owned = await prisma.organizationManager.count({
    where: { userId, role: 'OWNER' },
  });
  return owned > 0 ? COMPANY_FILES_MAX_BYTES : OWNER_FILES_MAX_BYTES;
}

const UNUSED = Prisma.sql`"type" IN ('PRINT', 'SHARED_PRINT')
  AND "status" = 'DONE'
  AND COALESCE("usedAt", "finishedAt") < (now() AT TIME ZONE 'UTC')
    - ${JUST_USED_SECONDS}::int * interval '1 second'`;

/**
 * `pg_column_size` reads the size without the file. `SKIP LOCKED` leaves out a
 * job another container deletes or marks as used; its conditions are checked
 * again after the lock.
 */
function deleteUnused(
  prisma: PrismaService,
  whose: Prisma.Sql,
  maxBytes: number,
): Promise<number> {
  return prisma.$executeRaw`
    WITH "sized" AS (
      SELECT "id", "type", (${UNUSED}) AS "unused",
        COALESCE("usedAt", "finishedAt") AS "lastUse",
        COALESCE(pg_column_size("file"), 0)
          + COALESCE(pg_column_size("pdf"), 0) AS "bytes"
      FROM "Job" WHERE ${whose}
    ), "ranked" AS (
      SELECT "id",
        (SELECT SUM("bytes") FROM "sized") - ${maxBytes}::bigint AS "excess",
        SUM("bytes") OVER (
          ORDER BY "type" = 'SHARED_PRINT', "lastUse", "id"
        ) - "bytes" AS "deletedBefore"
      FROM "sized" WHERE "unused"
    )
    DELETE FROM "Job" WHERE "id" IN (
      SELECT "id" FROM "Job"
      WHERE "id" IN (
        SELECT "id" FROM "ranked" WHERE "deletedBefore" < "excess"
      ) AND ${UNUSED}
      FOR UPDATE SKIP LOCKED
    )`;
}
