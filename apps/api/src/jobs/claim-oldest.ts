import type { JobType } from '../generated/client';
import type { PrismaService } from '../prisma.service';
import { ACTIVE, type Run } from './job-queue';

/**
 * Takes the oldest job of a queue that waits, or whose worker died and let the
 * lease run out. `SKIP LOCKED` lets parallel workers take different ones.
 */
export async function claimOldest<Input>(
  prisma: PrismaService,
  type: JobType,
  { attemptsMax, leaseSeconds }: { attemptsMax: number; leaseSeconds: number },
): Promise<(Run & { input: Input }) | undefined> {
  const [job] = await prisma.$queryRaw<(Run & { input: Input })[]>`
    UPDATE "Job"
    SET "status" = 'RUNNING',
        "attempts" = "attempts" + 1,
        "lockedUntil" = (now() AT TIME ZONE 'UTC')
          + ${leaseSeconds}::int * interval '1 second'
    WHERE "id" = (
      SELECT "id" FROM "Job"
      WHERE "type" = ${type}::"JobType"
        AND "status" IN ('QUEUED', 'RUNNING')
        AND "attempts" < ${attemptsMax}::int
        AND ("lockedUntil" IS NULL
          OR "lockedUntil" < (now() AT TIME ZONE 'UTC'))
      ORDER BY "createdAt", "id"
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id", "attempts", "input"`;
  return job;
}

/** How many jobs of its queue are served before a job that waits. */
export const jobsAhead = (
  prisma: PrismaService,
  type: JobType,
  { id, createdAt }: { id: string; createdAt: Date },
): Promise<number> =>
  prisma.job.count({
    where: {
      type,
      status: { in: ACTIVE },
      OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }],
    },
  });
