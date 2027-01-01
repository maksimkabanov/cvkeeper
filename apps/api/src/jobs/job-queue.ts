import type { Entitlements } from '../entitlements/entitlements.service';
import type { FlowMetric } from '../entitlements/plans';
import { SERVICE_LIMITS_ID } from '../entitlements/usage-counters';
import {
  JobStatus,
  type JobType,
  PickCover,
  Prisma,
} from '../generated/client';
import type { PrismaService } from '../prisma.service';
import { makeRoom } from './job-files';

export const ACTIVE = [JobStatus.QUEUED, JobStatus.RUNNING];
export const OVER = [JobStatus.DONE, JobStatus.FAILED];

/** Many requests at once wait for a connection instead of failing. */
export const JOB_TRANSACTION = { maxWait: 15_000, timeout: 15_000 };

/** How exact `Job.usedAt` is, so that not every request writes. */
const USED_EVERY_MS = 60_000;

/** One run of a job. `attempts` tells it from a later run of the same job. */
export type Run = { id: string; attempts: number };

/** What is stored in the transaction that ends a job, only if the run still had it. */
type AlsoStore = (tx: Prisma.TransactionClient) => Promise<void>;

type QueueRules = {
  type: JobType;
  /** The limit a job is paid with; a failed job gives its use back, see `failuresCount`. */
  metric: FlowMetric;
  /** The limit of attempts, of the user and of the whole service, see `failUnpaid`. */
  attemptMetric?: FlowMetric;
  /** How often a job is run when it is not to blame for the failure. */
  attemptsMax: number;
  /** The pause before the next attempt. */
  retryDelayMs: number;
  /** A job nobody could finish for so long is given up. */
  waitMaxMs: number;
  /** How long a job that is over is kept. */
  keptMs: number;
  /** A failed job gives nothing back: the limit is against abuse. */
  failuresCount?: boolean;
};

/**
 * What the queues in the table `Job` share: a table, so work survives a
 * restart and the two containers of a deploy share it. How jobs are added and
 * claimed is up to each queue.
 */
export abstract class JobQueue {
  protected constructor(
    protected readonly prisma: PrismaService,
    protected readonly entitlements: Entitlements,
    private readonly rules: QueueRules,
  ) {}

  /** Forgets a job of the user that is over. False when there is none. */
  async dismiss(userId: string, id: string): Promise<boolean> {
    const { type } = this.rules;
    const { count } = await this.prisma.job.deleteMany({
      where: {
        id,
        createdById: userId,
        organizationId: null,
        type,
        status: { in: OVER },
      },
    });
    return count > 0;
  }

  /** Puts the job back for one more attempt, after a pause. */
  async retry({ id, attempts }: Run): Promise<void> {
    await this.prisma.job.updateMany({
      where: { id, attempts, status: JobStatus.RUNNING },
      data: {
        status: JobStatus.QUEUED,
        lockedUntil: new Date(Date.now() + this.rules.retryDelayMs),
      },
    });
  }

  /**
   * Fails the jobs nobody will take any more and deletes what was kept long
   * enough. Safe to run in two containers at once. Returns the failed ones.
   */
  async cleanUp(): Promise<number> {
    const { type, attemptsMax, waitMaxMs, keptMs } = this.rules;
    const now = Date.now();
    const lost = await this.prisma.job.findMany({
      where: {
        type,
        status: { in: ACTIVE },
        AND: [
          {
            OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date(now) } }],
          },
          {
            OR: [
              { attempts: { gte: attemptsMax } },
              { createdAt: { lt: new Date(now - waitMaxMs) } },
            ],
          },
        ],
      },
      select: { id: true, attempts: true },
    });
    let failed = 0;
    for (const { id, attempts } of lost) {
      if (await this.finishFailed({ id, attempts }, 'FAILED')) failed += 1;
    }
    await this.prisma.job.deleteMany({
      where: {
        type,
        status: { in: OVER },
        finishedAt: { lt: new Date(now - keptMs) },
      },
    });
    return failed;
  }

  /**
   * Keeps the PDF of a job that is done from being deleted for room while
   * somebody fetches it. False when it was just deleted.
   */
  protected async keepUsed(job: {
    id: string;
    usedAt: Date | null;
    finishedAt: Date | null;
  }): Promise<boolean> {
    const { id, usedAt, finishedAt } = job;
    const last = (usedAt ?? finishedAt)?.getTime() ?? 0;
    if (last > Date.now() - USED_EVERY_MS) return true;
    const { count } = await this.prisma.job.updateMany({
      where: { id, status: JobStatus.DONE },
      data: { usedAt: new Date() },
    });
    return count > 0;
  }

  protected async finishDone(
    run: Run,
    outcome: { result: Prisma.InputJsonObject; pdf?: Uint8Array<ArrayBuffer> },
    alsoStore?: AlsoStore,
  ): Promise<boolean> {
    if (outcome.pdf) {
      const job = await this.prisma.job.findFirst({
        where: { id: run.id },
        select: { createdById: true },
      });
      if (!job) return false;
      await makeRoom(this.prisma, job.createdById, outcome.pdf.length);
    }
    return this.finish(
      run,
      { ...outcome, status: JobStatus.DONE },
      undefined,
      undefined,
      alsoStore,
    );
  }

  /**
   * Without `attempts` it ends the job whichever run has it; `only` narrows
   * down in which state.
   */
  protected finishFailed(
    run: Pick<Run, 'id'> & Partial<Run>,
    problem: string,
    only?: Prisma.JobWhereInput,
  ): Promise<boolean> {
    return this.finish(run, { status: JobStatus.FAILED, problem }, only);
  }

  /**
   * Ends a job that the model refused because we have not paid. It cost nothing
   * and nobody abused anything, so the attempts are given back too, or the
   * limits would stay used up after the owner has paid.
   */
  failUnpaid(run: Run): Promise<boolean> {
    return this.finish(
      run,
      { status: JobStatus.FAILED, problem: 'FAILED' },
      undefined,
      this.rules.attemptMetric,
    );
  }

  /** Ends a job once: false when the run had lost it or it was over. */
  private finish(
    { id, attempts }: Pick<Run, 'id'> & Partial<Run>,
    outcome: Prisma.JobUpdateManyMutationInput,
    only?: Prisma.JobWhereInput,
    unusedAttempt?: FlowMetric,
    alsoStore?: AlsoStore,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.job.updateMany({
        where: {
          id,
          ...(attempts !== undefined && { attempts }),
          status: { in: ACTIVE },
          ...only,
        },
        data: {
          ...outcome,
          file: null,
          input: Prisma.DbNull,
          lockedUntil: null,
          finishedAt: new Date(),
        },
      });
      if (count === 0) return false;
      await alsoStore?.(tx);
      if (
        outcome.status === JobStatus.FAILED &&
        (unusedAttempt || !this.rules.failuresCount)
      ) {
        const { createdById, limitsId, shareOfId, usePeriodStart, pickId } =
          await tx.job.findUniqueOrThrow({
            where: { id },
            select: {
              createdById: true,
              limitsId: true,
              shareOfId: true,
              usePeriodStart: true,
              pickId: true,
            },
          });
        // What paid for it pays for another try, as free as this one when it was not to blame
        if (pickId) {
          const wasFirst = limitsId === SERVICE_LIMITS_ID;
          await tx.job.updateMany({
            where: { id: pickId },
            data: { cover: unusedAttempt && wasFirst ? null : PickCover.AGAIN },
          });
        }
        const use = {
          limitsId: limitsId ?? createdById,
          metric: this.rules.metric,
          periodStart: usePeriodStart,
          ...(shareOfId && { shareOfId }),
        };
        if (unusedAttempt) {
          await this.entitlements.giveBackUnpaid(tx, use, unusedAttempt);
        } else {
          await this.entitlements.giveBack(tx, use);
        }
      }
      return true;
    });
  }
}
