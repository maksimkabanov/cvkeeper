import { Injectable } from '@nestjs/common';
import { Entitlements } from '../entitlements/entitlements.service';
import { JobStatus, JobType } from '../generated/client';
import { ACTIVE, JobQueue, type Run } from '../jobs/job-queue';
import type { ClaimedPrint } from '../prints/print-queue';
import type { PrintedPdf } from '../prints/renderer-client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import type { OpenResume } from './open-resume';

/** The privacy policy promises it. */
export const SHARED_PDF_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * A print that failed is not tried again for every reader who asks: long enough
 * that an outage of the renderer does not use up the limit of the day.
 */
export const FAILURE_KEPT_MS = 15 * 60 * 1000;

const ATTEMPTS_MAX = 2;

/** Longer than a print may take (`PRINT_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 75;

/** What a print is taken to need before the first one is done. */
const USUAL_PRINT_MS = 1_500;

const TYPE = JobType.SHARED_PRINT;

/**
 * PDFs for the readers of links and offers: one job for a version, whoever asks,
 * and its PDF is kept for the next readers. One is printed at a time in all
 * containers, so strangers leave the renderer to users. The job goes with its
 * link.
 *
 * The limit is not one of a plan: it stops an owner who changes a profile only
 * to have it printed again and again. So it is counted by owner, not by link,
 * and a failed print counts too.
 */
@Injectable()
export class SharedPrintQueue extends JobQueue {
  private printMs = USUAL_PRINT_MS;

  constructor(
    prisma: PrismaService,
    private readonly users: UsersService,
    entitlements: Entitlements,
  ) {
    super(prisma, entitlements, {
      type: TYPE,
      metric: 'sharedPrints',
      attemptsMax: ATTEMPTS_MAX,
      retryDelayMs: 5_000,
      waitMaxMs: 15 * 60 * 1000,
      keptMs: SHARED_PDF_KEPT_MS,
      failuresCount: true,
    });
  }

  /** The state of the PDF of this version; undefined when it must be added. */
  async find(page: string): Promise<JobStatus | undefined> {
    const job = await this.prisma.job.findUnique({
      where: { page },
      select: { id: true, status: true, usedAt: true, finishedAt: true },
    });
    if (!job || isOldFailure(job)) return undefined;
    // The reader fetches the PDF next
    if (job.status === JobStatus.DONE && !(await this.keepUsed(job)))
      return undefined;
    return job.status;
  }

  /**
   * Adds the print unless another reader just has. Refuses with
   * `LimitReachedException` of the owner, or `LinkChanged`.
   */
  async add(resume: OpenResume, request: unknown): Promise<void> {
    const { of, ownerId, page } = resume;
    await this.prisma.$transaction(
      async (tx) => {
        // Also makes readers who come together wait for each other
        await this.users.lockActive(tx, ownerId, { evenStopped: true });
        // Before its jobs, as closing the link locks them in this order too
        await resume.lock(tx);
        const job = await tx.job.findUnique({
          where: { page },
          select: { status: true, finishedAt: true },
        });
        if (job && !isOldFailure(job)) return;
        // Earlier versions, which no reader gets any more, and the old failure
        await tx.job.deleteMany({ where: { ...of, type: TYPE } });
        const use = await this.entitlements.spend(
          tx,
          // The `limitsId` of an individual is not known here, so not their
          // plan: all of these have the same limit. Of a company it is looked up
          { userId: ownerId, limitsId: ownerId },
          'sharedPrints',
        );
        await tx.job.create({
          data: {
            createdById: ownerId,
            ...of,
            page,
            type: TYPE,
            fileName: '',
            file: new Uint8Array(Buffer.from(JSON.stringify(request))),
            usePeriodStart: use.periodStart,
            limitsId: use.limitsId,
          },
        });
      },
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  async pdf(page: string): Promise<PrintedPdf | undefined> {
    const job = await this.prisma.job.findUnique({
      where: { page, status: JobStatus.DONE },
      select: { pdf: true, result: true },
    });
    if (!job?.pdf) return undefined;
    const { disposition } = job.result as { disposition: string };
    return { pdf: Buffer.from(job.pdf), disposition };
  }

  /** About how long until the PDF is there. */
  async secondsLeft(page: string): Promise<number> {
    const job = await this.prisma.job.findUnique({
      where: { page },
      select: { createdAt: true },
    });
    const before = job
      ? await this.prisma.job.count({
          where: {
            type: TYPE,
            status: { in: ACTIVE },
            createdAt: { lt: job.createdAt },
          },
        })
      : 0;
    return Math.ceil(((before + 1) * this.printMs) / 1000);
  }

  /** Learns how long a print takes, for `secondsLeft`. */
  tookMs(ms: number): void {
    this.printMs += (ms - this.printMs) / 5;
  }

  /** Takes the oldest print when none runs. */
  async claim(): Promise<ClaimedPrint | undefined> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('shared-print-queue', 0))`;
      const [job] = await tx.$queryRaw<ClaimedPrint[]>`
        UPDATE "Job"
        SET "status" = 'RUNNING',
            "attempts" = "attempts" + 1,
            "lockedUntil" = (now() AT TIME ZONE 'UTC')
              + ${LEASE_SECONDS}::int * interval '1 second'
        WHERE "id" = (
          SELECT "next"."id" FROM "Job" "next"
          WHERE "next"."type" = 'SHARED_PRINT'
            AND "next"."status" IN ('QUEUED', 'RUNNING')
            AND "next"."attempts" < ${ATTEMPTS_MAX}::int
            AND ("next"."lockedUntil" IS NULL
              OR "next"."lockedUntil" < (now() AT TIME ZONE 'UTC'))
            AND NOT EXISTS (
              SELECT 1 FROM "Job" "other"
              WHERE "other"."type" = 'SHARED_PRINT'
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

  /** Stores the PDF. False when its link was closed or changed meanwhile. */
  succeed(run: Run, { pdf, disposition }: PrintedPdf): Promise<boolean> {
    return this.finishDone(run, {
      pdf: new Uint8Array(pdf),
      result: { disposition },
    });
  }

  /** One more attempt, unless it would end the same. */
  async failed(run: Run, final: boolean): Promise<void> {
    if (!final && run.attempts < ATTEMPTS_MAX) await this.retry(run);
    else await this.finishFailed(run, final ? 'REFUSED' : 'FAILED');
  }

  /**
   * Also deletes the PDFs of earlier versions, which may show what was removed,
   * and those of offers that are over.
   */
  override async cleanUp(): Promise<number> {
    await this.prisma.$executeRaw`
      DELETE FROM "Job" "job"
      USING "ResumeLink" "link", "ProfileData" "profile"
      WHERE "job"."type" = 'SHARED_PRINT'
        AND "link"."id" = "job"."linkId"
        AND "profile"."id" = "link"."profileDataId"
        AND "job"."page" <> concat_ws(' ', "link"."id",
          floor(extract(epoch FROM "link"."updatedAt") * 1000)::bigint,
          floor(extract(epoch FROM "profile"."updatedAt") * 1000)::bigint)`;
    await this.prisma.$executeRaw`
      DELETE FROM "Job" "job"
      USING "OfferPerson" "person", "Offer" "offer"
      WHERE "job"."type" = 'SHARED_PRINT'
        AND "person"."id" = "job"."offerPersonId"
        AND "offer"."id" = "person"."offerId"
        AND ("job"."page" <> concat_ws(' ', "person"."id", "person"."version")
          OR "offer"."status" = 'CLOSED'
          OR ("offer"."status" = 'OPEN'
            AND "offer"."expiresAt" <= (now() AT TIME ZONE 'UTC')))`;
    return super.cleanUp();
  }
}

const isOldFailure = (job: { status: JobStatus; finishedAt: Date | null }) =>
  job.status === JobStatus.FAILED &&
  (job.finishedAt?.getTime() ?? 0) < Date.now() - FAILURE_KEPT_MS;
