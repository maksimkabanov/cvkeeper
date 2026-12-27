import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { Entitlements } from '../entitlements/entitlements.service';
import { JobStatus, JobType, type Prisma } from '../generated/client';
import { ACTIVE, JobQueue, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { contentHashOf } from './content-hash';
import type { PrintJobDto, PrintProblem } from './dto/print-job.dto';
import type { PrintedPdf } from './renderer-client';

/**
 * Prints of one user that wait or run: more than a person needs at once. Their
 * requests are kept in the database until they are printed.
 */
export const USER_PRINTS_MAX = 5;

/** Prints one process asks the renderer for at once: as many as it runs. */
export const CONCURRENT_PRINTS = 2;

/**
 * How long a waiting print is kept when nobody asks for it: enough to reload
 * the page. Whoever closed it gets the print back after that.
 */
export const AWAY_MS = 15_000;

/**
 * The same until the first request that waits for the print. During a deploy
 * that request may reach a container of the release before `keep`, which holds
 * it for 25 seconds.
 */
const FIRST_AWAY_MS = 45_000;

/** What a print is taken to need before the first one is done. */
const USUAL_PRINT_MS = 1_500;

/** How often a print is tried when the renderer, not the request, is to blame. */
export const ATTEMPTS_MAX = 2;

/** Longer than a print may take (`PRINT_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 75;

const RETRY_DELAY_MS = 5_000;
const WAIT_MAX_MS = 15 * 60 * 1000;

/** The privacy policy promises it. */
export const PDF_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * What a PDF given out again has left at least: a browser inside an app fetches
 * it only when the user taps a button.
 */
const FETCH_MS = 60 * 60 * 1000;

const TYPE = JobType.PRINT;

export type ClaimedPrint = Run & { request: Uint8Array };

/** The name on the resume to print; the renderer checks the rest. */
const nameIn = (request: unknown): unknown =>
  (request as { data?: { basics?: { name?: unknown } | null } | null } | null)
    ?.data?.basics?.name;

/**
 * The queue of PDFs to print. The oldest goes first, but a user has one
 * running print at a time, so many prints of one do not hold up the others.
 */
@Injectable()
export class PrintQueue extends JobQueue {
  private printMs = USUAL_PRINT_MS;

  constructor(
    prisma: PrismaService,
    private readonly users: UsersService,
    entitlements: Entitlements,
  ) {
    super(prisma, entitlements, {
      type: TYPE,
      metric: 'prints',
      attemptsMax: ATTEMPTS_MAX,
      retryDelayMs: RETRY_DELAY_MS,
      waitMaxMs: WAIT_MAX_MS,
      keptMs: PDF_KEPT_MS,
    });
  }

  /**
   * Stores the request and counts the print in one transaction. The same resume
   * again is the print that is there, which costs nothing, also over the limit.
   */
  async add(account: Account, request: unknown): Promise<string> {
    const contentHash = contentHashOf(request);
    // Prints the user has left must not count against this one
    await this.cancelAbandoned(account.userId);
    return this.prisma.$transaction(
      async (tx) => {
        // Also makes two clicks wait for each other
        await this.users.lockActive(tx, account.userId);
        const same = await this.reuse(tx, account.userId, contentHash);
        if (same) return same;
        const mine = await tx.job.count({
          where: {
            createdById: account.userId,
            type: TYPE,
            status: { in: ACTIVE },
          },
        });
        if (mine >= USER_PRINTS_MAX) {
          throw new HttpException(
            'Your other documents are still being printed',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        await this.entitlements.assertMayPrintName(
          tx,
          account,
          nameIn(request),
        );
        const use = await this.entitlements.spend(tx, account, 'prints');
        const { id } = await tx.job.create({
          data: {
            createdById: account.userId,
            type: TYPE,
            fileName: '',
            contentHash,
            // Bytes, as JSONB refuses the NUL characters a text may have
            file: new Uint8Array(Buffer.from(JSON.stringify(request))),
            usePeriodStart: use.periodStart,
            limitsId: use.limitsId,
            keptUntil: new Date(Date.now() + FIRST_AWAY_MS),
          },
          select: { id: true },
        });
        return id;
      },
      // Many prints at once wait for a connection instead of failing
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  /**
   * Whether `add` would give a print that is there. Its PDF is then kept for a
   * while, as the user is about to ask for it.
   */
  async isReady(userId: string, request: unknown): Promise<boolean> {
    const id = await this.reuse(this.prisma, userId, contentHashOf(request));
    return id !== undefined;
  }

  /** The print of the same content that waits, runs or has its PDF, kept for who asks now. */
  private async reuse(
    tx: Prisma.TransactionClient,
    userId: string,
    contentHash: string,
  ): Promise<string | undefined> {
    const now = Date.now();
    const states = [
      {
        where: { status: { in: ACTIVE } },
        data: { keptUntil: new Date(now + FIRST_AWAY_MS) },
      },
      // Second, as the print may end in between
      {
        where: {
          status: JobStatus.DONE,
          finishedAt: { gt: new Date(now - PDF_KEPT_MS + FETCH_MS) },
        },
        data: { usedAt: new Date(now) },
      },
    ];
    for (const { where, data } of states) {
      const same = { ...where, createdById: userId, type: TYPE, contentHash };
      const job = await tx.job.findFirst({
        where: same,
        select: { id: true },
      });
      if (!job) continue;
      // Asked again: it may be over, or deleted for room
      const { count } = await tx.job.updateMany({
        where: { ...same, id: job.id },
        data,
      });
      if (count > 0) return job.id;
    }
    return undefined;
  }

  async find(userId: string, id: string): Promise<PrintJobDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { id, createdById: userId, type: TYPE },
      select: { status: true, problem: true, usedAt: true, finishedAt: true },
    });
    if (!job) return undefined;
    // Its PDF is fetched next
    if (job.status === JobStatus.DONE && !(await this.keepUsed({ id, ...job })))
      return undefined;
    const { status, problem } = job;
    return {
      id,
      status,
      ...(problem !== null && { problem: problem as PrintProblem }),
    };
  }

  /** Somebody waits for the print: keeps it for `AWAY_MS` more. */
  async keep(userId: string, id: string): Promise<void> {
    await this.prisma.job.updateMany({
      where: {
        id,
        createdById: userId,
        type: TYPE,
        // Also while it runs: it may have to wait for another attempt
        status: { in: ACTIVE },
        // Never sets it: one of the previous release is not asked for this way
        keptUntil: { not: null },
      },
      data: { keptUntil: new Date(Date.now() + AWAY_MS) },
    });
  }

  /**
   * Gives up the waiting prints of those who have closed the page and gives
   * them back: of one user, or of all. Safe to run in two containers at once.
   */
  async cancelAbandoned(userId?: string): Promise<void> {
    const abandoned = {
      ...(userId !== undefined && { createdById: userId }),
      type: TYPE,
      status: JobStatus.QUEUED,
      keptUntil: { lt: new Date() },
    };
    const jobs = await this.prisma.job.findMany({
      where: abandoned,
      select: { id: true },
    });
    for (const { id } of jobs) {
      // Asked again: the user may have come back since
      await this.finishFailed({ id }, 'FAILED', abandoned);
    }
  }

  /** Learns how long a print takes, for `secondsLeft`. */
  tookMs(ms: number): void {
    this.printMs += (ms - this.printMs) / 5;
  }

  /**
   * About how long until the print is done; undefined when it is over. It counts
   * the prints before it, so ask once for an answer, not in a loop.
   */
  async secondsLeft(userId: string, id: string): Promise<number | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { id, createdById: userId, type: TYPE, status: { in: ACTIVE } },
      select: { status: true, createdAt: true },
    });
    if (!job) return undefined;
    if (job.status === JobStatus.RUNNING) return Math.ceil(this.printMs / 1000);
    const { createdAt } = job;
    const ahead = {
      type: TYPE,
      OR: [
        { status: JobStatus.RUNNING },
        {
          status: JobStatus.QUEUED,
          OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }],
        },
      ],
    };
    const [all, mine] = await Promise.all([
      this.prisma.job.count({ where: ahead }),
      this.prisma.job.count({ where: { ...ahead, createdById: userId } }),
    ]);
    // Those of one user are printed one after another
    const turns = Math.max(all / CONCURRENT_PRINTS, mine) + 1;
    return Math.ceil((turns * this.printMs) / 1000);
  }

  async pdf(userId: string, id: string): Promise<PrintedPdf | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { id, createdById: userId, type: TYPE, status: JobStatus.DONE },
      select: { pdf: true, result: true },
    });
    if (!job?.pdf) return undefined;
    const { disposition } = job.result as { disposition: string };
    return { pdf: Buffer.from(job.pdf), disposition };
  }

  /**
   * Takes the oldest print of a user who has none running, or one whose
   * worker died and let the lease run out. Claims wait for each other, or two
   * at once would take two prints of the same user.
   */
  async claim(): Promise<ClaimedPrint | undefined> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('print-queue', 0))`;
      const [job] = await tx.$queryRaw<ClaimedPrint[]>`
        UPDATE "Job"
        SET "status" = 'RUNNING',
            "attempts" = "attempts" + 1,
            "lockedUntil" = (now() AT TIME ZONE 'UTC')
              + ${LEASE_SECONDS}::int * interval '1 second'
        WHERE "id" = (
          SELECT "next"."id" FROM "Job" "next"
          WHERE "next"."type" = 'PRINT'
            AND "next"."status" IN ('QUEUED', 'RUNNING')
            AND "next"."attempts" < ${ATTEMPTS_MAX}::int
            AND ("next"."lockedUntil" IS NULL
              OR "next"."lockedUntil" < (now() AT TIME ZONE 'UTC'))
            AND NOT EXISTS (
              SELECT 1 FROM "Job" "other"
              WHERE "other"."createdById" = "next"."createdById"
                AND "other"."type" = 'PRINT'
                AND "other"."status" = 'RUNNING'
                AND "other"."lockedUntil" >= (now() AT TIME ZONE 'UTC')
            )
          ORDER BY "next"."createdAt", "next"."id"
          LIMIT 1
          FOR UPDATE OF "next" SKIP LOCKED
        )
        RETURNING "id", "attempts", "file" AS "request"`;
      return job;
    });
  }

  /** Stores the PDF. False when the run had lost the job. */
  succeed(run: Run, { pdf, disposition }: PrintedPdf): Promise<boolean> {
    return this.finishDone(run, {
      pdf: new Uint8Array(pdf),
      result: { disposition },
    });
  }

  /** Ends the job without a PDF and gives the print back to the user. */
  fail(run: Run, problem: PrintProblem): Promise<boolean> {
    return this.finishFailed(run, problem);
  }
}
