import type { JobType } from '../generated/client';
import type { PrismaService } from '../prisma.service';
import { ACTIVE, type Run } from './job-queue';

/**
 * Takes the oldest job of a queue that waits, or whose worker died and let the
 * lease run out. Who has fewer jobs running goes first, so many jobs of one
 * user do not keep the others waiting. `SKIP LOCKED` lets parallel workers take
 * different ones.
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
      SELECT "id" FROM "Job" AS "waiting"
      WHERE "type" = ${type}::"JobType"
        AND "status" IN ('QUEUED', 'RUNNING')
        AND "attempts" < ${attemptsMax}::int
        AND ("lockedUntil" IS NULL
          OR "lockedUntil" < (now() AT TIME ZONE 'UTC'))
      ORDER BY (
        SELECT count(*) FROM "Job" AS "running"
        WHERE "running"."type" = "waiting"."type"
          AND "running"."createdById" = "waiting"."createdById"
          AND "running"."status" = 'RUNNING'
          AND "running"."lockedUntil" >= (now() AT TIME ZONE 'UTC')
      ), "createdAt", "id"
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id", "attempts", "input"`;
  return job;
}

/**
 * About how many jobs of its queue are served before a job that waits. Users
 * take turns, so of many jobs of somebody else only as many count as the user
 * has in front, and one more.
 */
export async function jobsAhead(
  prisma: PrismaService,
  type: JobType,
  job: { id: string; createdAt: Date; createdById: string },
): Promise<number> {
  const { id, createdAt, createdById } = job;
  const waiting = await prisma.job.groupBy({
    by: ['createdById'],
    where: {
      type,
      status: { in: ACTIVE },
      OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }],
    },
    _count: true,
  });
  const mine =
    waiting.find((group) => group.createdById === createdById)?._count ?? 0;
  return waiting
    .filter((group) => group.createdById !== createdById)
    .reduce((sum, { _count }) => sum + Math.min(_count, mine + 1), mine);
}
