import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';
import { Entitlements } from '../entitlements/entitlements.service';
import { JobStatus, JobType } from '../generated/client';
import { JobQueue, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import type { PrintJobDto, PrintProblem } from './dto/print-job.dto';
import type { PrintedPdf } from './renderer-client';

/** Prints that wait or run, of all users together: it protects the disk. */
export const QUEUE_MAX = 200;

/** How often a print is tried when the renderer, not the request, is to blame. */
export const ATTEMPTS_MAX = 2;

/** Longer than a print may take (`PRINT_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 75;

const RETRY_DELAY_MS = 5_000;
const WAIT_MAX_MS = 15 * 60 * 1000;

/** The privacy policy promises it. */
export const PDF_KEPT_MS = 60 * 60 * 1000;

const TYPE = JobType.PRINT;

export type ClaimedPrint = Run & { request: Uint8Array };

/**
 * The queue of PDFs to print. The oldest goes first, but a user has one
 * running print at a time, so many prints of one do not hold up the others.
 */
@Injectable()
export class PrintQueue extends JobQueue {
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

  /** Stores the request and counts the print in one transaction. */
  async add(account: Account, request: unknown): Promise<string> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.users.lockActive(tx, account.userId);
        // Parallel prints may pass it by a few
        if ((await this.countActive(tx)) >= QUEUE_MAX) {
          const error = new ServiceUnavailableException(
            'Too many documents are being printed, try again shortly',
          );
          // A 503 is not reported by itself, but nobody should be turned away
          reportError(error, { operation: 'print-queue' });
          throw error;
        }
        const use = await this.entitlements.spend(tx, account, 'prints');
        const { id } = await tx.job.create({
          data: {
            createdById: account.userId,
            type: TYPE,
            fileName: '',
            // Bytes, as JSONB refuses the NUL characters a text may have
            file: new Uint8Array(Buffer.from(JSON.stringify(request))),
            usePeriodStart: use.periodStart,
            limitsId: use.limitsId,
          },
          select: { id: true },
        });
        return id;
      },
      // Many prints at once wait for a connection instead of failing
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  async find(userId: string, id: string): Promise<PrintJobDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { id, createdById: userId, type: TYPE },
      select: { status: true, problem: true, createdAt: true },
    });
    if (!job) return undefined;
    const { status, problem, createdAt } = job;
    return {
      id,
      status,
      ...(problem !== null && { problem: problem as PrintProblem }),
      ...(status === JobStatus.QUEUED && {
        position: await this.positionOf(createdAt, id),
      }),
    };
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

  /** Ends a print nobody waits for any more. False when it was over. */
  abandon(id: string): Promise<boolean> {
    return this.finishFailed({ id }, 'FAILED');
  }
}
