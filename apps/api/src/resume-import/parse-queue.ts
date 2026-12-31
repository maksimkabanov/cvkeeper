import { ConflictException, Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import { ServiceLimitReachedException } from '../entitlements/limit-reached';
import type { FlowLimit } from '../entitlements/plans';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { makeRoom } from '../jobs/job-files';
import { JOB_TRANSACTION, JobQueue, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { DAY_MS } from '../durations';
import type { ParseJobDto } from './dto/resume-import.dto';
import type { ParseProblem } from './resume-extractor';

/**
 * Files read at the same time by one process. Each is held in memory several
 * times over: eight of the largest take about 350 MB, so look at `mem_limit` of
 * `deploy/docker-compose.yml` before raising it.
 */
export const CONCURRENT_READS = 8;

/**
 * Files of one owner read at the same time by all processes. Below
 * `CONCURRENT_READS`, so a company with many files leaves a place for the others.
 */
export const OWNER_READS = 6;

/**
 * Files sent to the model in a day, of all users together. The limits of a
 * user cost an attacker only one email each; this one caps the bill, and with it
 * the files that wait.
 */
export const SERVICE_READS: FlowLimit = { limit: 200, days: 1 };

/**
 * Up to which use of `SERVICE_READS` files of companies are taken: the rest of
 * the day is for people, whom a few large uploads must not leave without any.
 */
export const COMPANY_SERVICE_READS: FlowLimit = {
  ...SERVICE_READS,
  limit: 150,
};

/** How often a file is read when the model, not the file, is to blame. */
export const ATTEMPTS_MAX = 2;

/** Longer than a reading may take (`READ_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 90;

/** What a reading is taken to need before the first one is done. */
const USUAL_READ_MS = 20_000;

const RETRY_DELAY_MS = 30_000;

/**
 * How long after its upload a file waits for a busy model without losing an
 * attempt. Not for ever: a part of a reading may be paid each time.
 */
const BUSY_PATIENCE_MS = 30 * 60_000;

/** A file nobody could read for so long is given up, e.g. without an API key. */
const WAIT_MAX_MS = DAY_MS;

/** A draft costs the user one of a few readings, so it waits for them a while. */
export const RESULT_KEPT_MS = 7 * DAY_MS;

const TYPE = JobType.PARSE;

export type ClaimedJob = Run & { file: Uint8Array; createdAt: Date };

/** Whose turn it is: a company takes turns as one, whoever sent its files. */
const OWNER = Prisma.sql`COALESCE("organizationId", "createdById")`;

/** The files of one owner that are not read yet; `reading` of them are being read. */
type Waiting = { files: number; reading: number };

/**
 * About how many rounds of reading `mine` files of one owner take, when others
 * came earlier. Everybody gets their turns, so of a long line of somebody else
 * only as many files count as there are of mine, or as are being read already.
 */
export function roundsLeft(mine: number, others: Waiting[]): number {
  const before = others.reduce(
    (sum, { files, reading }) => sum + Math.max(reading, Math.min(files, mine)),
    0,
  );
  return Math.max(
    Math.ceil(mine / OWNER_READS),
    Math.ceil((mine + before) / CONCURRENT_READS),
  );
}

/**
 * The queue of files to read. A person has one reading at a time, a company
 * many: owners take turns, see `claim`.
 */
@Injectable()
export class ParseQueue extends JobQueue {
  private readMs = USUAL_READ_MS;

  constructor(
    prisma: PrismaService,
    private readonly users: UsersService,
    entitlements: Entitlements,
  ) {
    super(prisma, entitlements, {
      type: TYPE,
      metric: 'parses',
      attemptMetric: 'parseAttempts',
      attemptsMax: ATTEMPTS_MAX,
      retryDelayMs: RETRY_DELAY_MS,
      waitMaxMs: WAIT_MAX_MS,
      keptMs: RESULT_KEPT_MS,
    });
  }

  /**
   * Stores a file and counts the reading in one transaction. The attempt of
   * the day stays counted even when the reading fails, since the model is paid
   * for it.
   */
  async add(account: Account, fileName: string, file: Buffer): Promise<void> {
    const { userId } = account;
    await makeRoom(this.prisma, userId, file.length);
    await this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const mine = { createdById: userId, organizationId: null, type: TYPE };
      // A failed reading gives way to the next one, a draft does not
      await tx.job.deleteMany({
        where: { ...mine, status: JobStatus.FAILED },
      });
      if (await tx.job.count({ where: mine })) {
        throw new ConflictException('Another file is being read or is ready');
      }
      // No use in reading a file whose profile could not be saved
      await this.entitlements.assertProfileRoom(tx, account);
      const use = await this.pay(tx, account, SERVICE_READS);
      await tx.job.create({
        data: { ...mine, ...use, fileName, file: new Uint8Array(file) },
        select: { id: true },
      });
    }, JOB_TRANSACTION);
  }

  /**
   * One of many files of a company, in a transaction that holds `lockCompany`
   * and has found room for it.
   */
  async addForCompany(
    tx: Prisma.TransactionClient,
    account: Account,
    organizationId: string,
    { fileName, file }: { fileName: string; file: Buffer },
  ): Promise<void> {
    const use = await this.pay(tx, account, COMPANY_SERVICE_READS);
    await tx.job.create({
      data: {
        ...use,
        createdById: account.userId,
        organizationId,
        type: TYPE,
        fileName,
        file: new Uint8Array(file),
      },
      select: { id: true },
    });
  }

  /** Counts one reading, or refuses it. */
  private async pay(
    tx: Prisma.TransactionClient,
    account: Account,
    ofService: FlowLimit,
  ): Promise<{ usePeriodStart: Date; limitsId: string }> {
    const use = await this.entitlements.spend(tx, account, 'parses');
    await this.entitlements.spend(tx, account, 'parseAttempts');
    // Last, so a refused user takes nothing from the others
    const { refusedUntil } = await this.entitlements.spendServiceWide(
      tx,
      'parseAttempts',
      ofService,
    );
    if (refusedUntil) throw new ServiceLimitReachedException(refusedUntil);
    return { usePeriodStart: use.periodStart, limitsId: use.limitsId };
  }

  /** Takes a file out of the queue that nobody reads yet. */
  cancel(organizationId: string, id: string): Promise<boolean> {
    return this.finishFailed({ id }, 'FAILED', {
      type: TYPE,
      organizationId,
      status: JobStatus.QUEUED,
    });
  }

  /** The user's last reading, not of the files of their company. */
  async current(userId: string): Promise<ParseJobDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { createdById: userId, organizationId: null, type: TYPE },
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
      ...((status === JobStatus.QUEUED || status === JobStatus.RUNNING) && {
        secondsLeft:
          status === JobStatus.RUNNING
            ? this.secondsOf(1)
            : await this.secondsLeft(userId, 1, { id, createdAt }),
      }),
    };
  }

  /** Learns how long a reading takes, for `secondsLeft`. */
  tookMs(ms: number): void {
    this.readMs += (ms - this.readMs) / 5;
  }

  private secondsOf(rounds: number): number {
    return Math.ceil((rounds * this.readMs) / 1000);
  }

  /** About how long until the `files` of an owner are read, up to the `last`. */
  async secondsLeft(
    ownerId: string,
    files: number,
    last: { id: string; createdAt: Date },
  ): Promise<number> {
    const others = await this.prisma.$queryRaw<Waiting[]>`
      SELECT count(*)::int AS "files",
        (count(*) FILTER (WHERE "status" = 'RUNNING'))::int AS "reading"
      FROM "Job"
      WHERE "type" = 'PARSE' AND "status" IN ('QUEUED', 'RUNNING')
        AND ${OWNER} <> ${ownerId}
        AND ("createdAt", "id") < (${last.createdAt}::timestamp, ${last.id})
      GROUP BY ${OWNER}`;
    return this.secondsOf(roundsLeft(files, others));
  }

  async result(userId: string, id: string) {
    return this.prisma.job.findFirst({
      where: {
        id,
        createdById: userId,
        organizationId: null,
        type: TYPE,
        status: JobStatus.DONE,
      },
      select: { fileName: true, result: true },
    });
  }

  /**
   * Takes a file that waits, or whose reader died and let the lease run out: of
   * the owner served longest ago, their oldest one. Who was never served counts
   * from their first file, so new people do not keep the others waiting. An owner with `OWNER_READS`
   * files being read waits. Workers choose one after another, or two of them
   * would give the same owner two turns.
   */
  async claim(): Promise<ClaimedJob | undefined> {
    const now = Prisma.sql`(now() AT TIME ZONE 'UTC')`;
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('claim:PARSE', 0))`;
      const [job] = await tx.$queryRaw<ClaimedJob[]>`
        WITH "owners" AS (
          SELECT ${OWNER} AS "ownerId",
            COALESCE(max("startedAt"), min("createdAt")) AS "since",
            count(*) FILTER (
              WHERE "status" = 'RUNNING' AND "lockedUntil" >= ${now}
            ) AS "running"
          FROM "Job" WHERE "type" = 'PARSE'
          GROUP BY 1
        )
        UPDATE "Job"
        SET "status" = 'RUNNING',
            "attempts" = "attempts" + 1,
            "startedAt" = clock_timestamp() AT TIME ZONE 'UTC',
            "lockedUntil" = ${now} + ${LEASE_SECONDS}::int * interval '1 second'
        WHERE "id" = (
          SELECT "id" FROM "Job" JOIN "owners" ON "ownerId" = ${OWNER}
          WHERE "type" = 'PARSE'
            AND "status" IN ('QUEUED', 'RUNNING')
            AND "attempts" < ${ATTEMPTS_MAX}::int
            AND ("lockedUntil" IS NULL OR "lockedUntil" < ${now})
            AND "running" < ${OWNER_READS}::int
          ORDER BY "since", "createdAt", "id"
          LIMIT 1
          FOR UPDATE OF "Job" SKIP LOCKED
        )
        RETURNING "id", "attempts", "file", "createdAt"`;
      return job;
    });
  }

  /**
   * Puts a file back that a busy model did not read, without counting the
   * attempt. False when the file has waited too long for that. The next run may
   * have the number of this one, which is over and changes nothing any more.
   */
  async postpone(
    { id, attempts, createdAt }: ClaimedJob,
    delayMs: number,
  ): Promise<boolean> {
    if (createdAt.getTime() < Date.now() - BUSY_PATIENCE_MS) return false;
    await this.prisma.job.updateMany({
      where: { id, attempts, status: JobStatus.RUNNING },
      data: {
        status: JobStatus.QUEUED,
        attempts: { decrement: 1 },
        lockedUntil: new Date(Date.now() + delayMs),
      },
    });
    return true;
  }

  /** Stores the draft. False when the run had lost the job. */
  succeed(run: Run, result: Record<string, unknown>): Promise<boolean> {
    return this.finishDone(run, { result: result as Prisma.InputJsonObject });
  }

  /** Ends the job without a draft and gives the reading back to the user. */
  fail(run: Run, problem: ParseProblem): Promise<boolean> {
    return this.finishFailed(run, problem);
  }
}
