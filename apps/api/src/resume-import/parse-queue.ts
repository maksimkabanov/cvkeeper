import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import type { FlowLimit } from '../entitlements/plans';
import { JobStatus, JobType, type Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import {
  ServiceLimitReachedException,
  type ParseJobDto,
} from './dto/resume-import.dto';
import type { ParseProblem } from './resume-extractor';

/** Files that wait or are being read, of all users together. */
export const QUEUE_MAX = 100;

/**
 * Files sent to the model in a day, of all users together. The limits of a
 * user cost an attacker only one email each; this one caps the bill.
 */
export const SERVICE_READS: FlowLimit = { limit: 200, days: 1 };

/** How often a file is read when the model, not the file, is to blame. */
export const ATTEMPTS_MAX = 2;

/** Longer than a reading may take (`READ_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 90;

const RETRY_DELAY_MS = 30_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A file nobody could read for so long is given up, e.g. without an API key. */
const WAIT_MAX_MS = DAY_MS;

/** A draft costs the user one of a few readings, so it waits for them a while. */
export const RESULT_KEPT_MS = 7 * DAY_MS;

const TYPE = JobType.PARSE;
const ACTIVE = [JobStatus.QUEUED, JobStatus.RUNNING];
const OVER = [JobStatus.DONE, JobStatus.FAILED];

/** One run of a job. `attempts` tells it from a later run of the same job. */
export type ClaimedJob = { id: string; attempts: number; file: Uint8Array };

type Run = Pick<ClaimedJob, 'id' | 'attempts'>;

/**
 * The queue of files to read: a table, so a file survives a restart and the
 * two containers of a deploy share the work. A user has one reading at a time,
 * so serving the oldest first is fair to everyone.
 */
@Injectable()
export class ParseQueue {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
  ) {}

  /**
   * Stores a file and counts the reading in one transaction. The attempt of
   * the day stays counted even when the reading fails, since the model is paid
   * for it.
   */
  async add(account: Account, fileName: string, file: Buffer): Promise<void> {
    const { userId } = account;
    await this.prisma.$transaction(
      async (tx) => {
        await this.users.lockActive(tx, userId);
        const mine = { createdById: userId, type: TYPE };
        // A failed reading gives way to the next one, a draft does not
        await tx.job.deleteMany({
          where: { ...mine, status: JobStatus.FAILED },
        });
        if (await tx.job.count({ where: mine })) {
          throw new ConflictException('Another file is being read or is ready');
        }
        // Parallel uploads may pass it by a few: it only protects the disk
        const waiting = await tx.job.count({
          where: { type: TYPE, status: { in: ACTIVE } },
        });
        if (waiting >= QUEUE_MAX) {
          throw new ServiceUnavailableException('The queue is full');
        }
        // No use in reading a file whose profile could not be saved
        await this.entitlements.assertProfileRoom(tx, userId);
        const use = await this.entitlements.spend(tx, account, 'parses');
        await this.entitlements.spend(tx, account, 'parseAttempts');
        // Last, so a refused user takes nothing from the others
        const { refusedUntil } = await this.entitlements.spendServiceWide(
          tx,
          'parseAttempts',
          SERVICE_READS,
        );
        if (refusedUntil) throw new ServiceLimitReachedException(refusedUntil);
        await tx.job.create({
          data: {
            ...mine,
            fileName,
            file: new Uint8Array(file),
            usePeriodStart: use.periodStart,
            limitsId: use.limitsId,
          },
          select: { id: true },
        });
      },
      // Many uploads at once wait for a connection instead of failing
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  /** The user's last reading. */
  async current(userId: string): Promise<ParseJobDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { createdById: userId, type: TYPE },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        fileName: true,
        problem: true,
        createdAt: true,
      },
    });
    if (!job) return undefined;
    const { id, status, fileName, problem, createdAt } = job;
    return {
      id,
      status,
      fileName,
      ...(problem !== null && { problem: problem as ParseProblem }),
      ...(status === JobStatus.QUEUED && {
        position: 1 + (await this.waitingBefore(createdAt, id)),
      }),
    };
  }

  private waitingBefore(createdAt: Date, id: string): Promise<number> {
    return this.prisma.job.count({
      where: {
        type: TYPE,
        status: JobStatus.QUEUED,
        OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }],
      },
    });
  }

  async result(userId: string, id: string) {
    return this.prisma.job.findFirst({
      where: { id, createdById: userId, type: TYPE, status: JobStatus.DONE },
      select: { fileName: true, result: true },
    });
  }

  /** Forgets a reading that is over. False when there is none. */
  async dismiss(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.job.deleteMany({
      where: { id, createdById: userId, type: TYPE, status: { in: OVER } },
    });
    return count > 0;
  }

  /**
   * Takes the oldest file that waits, or whose reader died and let the lease
   * run out. `SKIP LOCKED` lets parallel workers take different ones.
   */
  async claim(): Promise<ClaimedJob | undefined> {
    const [job] = await this.prisma.$queryRaw<ClaimedJob[]>`
      UPDATE "Job"
      SET "status" = 'RUNNING',
          "attempts" = "attempts" + 1,
          "lockedUntil" = (now() AT TIME ZONE 'UTC')
            + ${LEASE_SECONDS}::int * interval '1 second'
      WHERE "id" = (
        SELECT "id" FROM "Job"
        WHERE "type" = 'PARSE'
          AND "status" IN ('QUEUED', 'RUNNING')
          AND "attempts" < ${ATTEMPTS_MAX}::int
          AND ("lockedUntil" IS NULL
            OR "lockedUntil" < (now() AT TIME ZONE 'UTC'))
        ORDER BY "createdAt", "id"
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      )
      RETURNING "id", "attempts", "file"`;
    return job;
  }

  /** Stores the draft. False when the run had lost the job. */
  succeed(run: Run, result: Record<string, unknown>): Promise<boolean> {
    return this.finish(run, {
      status: JobStatus.DONE,
      result: result as Prisma.InputJsonObject,
    });
  }

  /** Ends the job without a draft and gives the reading back to the user. */
  fail(run: Run, problem: ParseProblem): Promise<boolean> {
    return this.finish(run, { status: JobStatus.FAILED, problem });
  }

  /** Puts the job back for one more attempt, after a pause. */
  async retry({ id, attempts }: Run): Promise<void> {
    await this.prisma.job.updateMany({
      where: { id, attempts, status: JobStatus.RUNNING },
      data: {
        status: JobStatus.QUEUED,
        lockedUntil: new Date(Date.now() + RETRY_DELAY_MS),
      },
    });
  }

  private finish(
    { id, attempts }: Run,
    outcome: Prisma.JobUpdateManyMutationInput,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.job.updateMany({
        where: { id, attempts, status: { in: ACTIVE } },
        data: {
          ...outcome,
          file: null,
          lockedUntil: null,
          finishedAt: new Date(),
        },
      });
      if (count === 0) return false;
      if (outcome.status === JobStatus.FAILED) {
        const { createdById, limitsId, usePeriodStart } =
          await tx.job.findUniqueOrThrow({
            where: { id },
            select: { createdById: true, limitsId: true, usePeriodStart: true },
          });
        await this.entitlements.giveBack(tx, {
          limitsId: limitsId ?? createdById,
          metric: 'parses',
          periodStart: usePeriodStart,
        });
      }
      return true;
    });
  }

  /**
   * Fails the jobs nobody will take any more and deletes what was kept long
   * enough. Safe to run in two containers at once. Returns the failed ones.
   */
  async cleanUp(): Promise<number> {
    const now = Date.now();
    const lost = await this.prisma.job.findMany({
      where: {
        type: TYPE,
        status: { in: ACTIVE },
        AND: [
          {
            OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date(now) } }],
          },
          {
            OR: [
              { attempts: { gte: ATTEMPTS_MAX } },
              { createdAt: { lt: new Date(now - WAIT_MAX_MS) } },
            ],
          },
        ],
      },
      select: { id: true, attempts: true },
    });
    let failed = 0;
    for (const job of lost) {
      if (await this.fail(job, 'FAILED')) failed += 1;
    }
    await this.prisma.job.deleteMany({
      where: {
        type: TYPE,
        status: { in: OVER },
        finishedAt: { lt: new Date(now - RESULT_KEPT_MS) },
      },
    });
    return failed;
  }
}
