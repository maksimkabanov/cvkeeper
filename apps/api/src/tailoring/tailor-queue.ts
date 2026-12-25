import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { ProfileAccess } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { ServiceLimitReachedException } from '../entitlements/limit-reached';
import type { FlowLimit } from '../entitlements/plans';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { ACTIVE, JobQueue, OVER, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { storable } from '../storable-text';
import { UsersService } from '../users/users.service';
import type {
  CreateTailoringDto,
  TailoringConflictDto,
  TailoringJobDto,
} from './dto/tailoring.dto';
import { profileForModel } from './profile-for-model';
import type {
  Tailoring,
  TailoringInput,
  TailoringProblem,
} from './resume-tailor';

/** Vacancies one process sends to the model at the same time. */
export const CONCURRENT_TAILORINGS = 3;

/** Requests of all users together in a day: caps the bill, as `SERVICE_READS`. */
export const SERVICE_TAILORINGS: FlowLimit = { limit: 200, days: 1 };

/** How often a vacancy is tried when the model, not the text, is to blame. */
export const ATTEMPTS_MAX = 2;

/** Longer than an answer may take (`TAILOR_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 90;

/** What an answer is taken to need before the first one is there. */
const USUAL_MS = 10_000;

const RETRY_DELAY_MS = 15_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The edits cost the user one of a few uses, so they wait for them a while. */
export const RESULT_KEPT_MS = 7 * DAY_MS;

const TYPE = JobType.TAILOR;

/** `updatedAt` of the profile the edits are made for. */
type ForVersion = { profileUpdatedAt: string };

export type ClaimedTailoring = Run & { input: TailoringInput & ForVersion };

export type StoredTailoring = Tailoring & ForVersion;

const conflict = (code: TailoringConflictDto['code'], message: string) => {
  const body: TailoringConflictDto = {
    statusCode: HttpStatus.CONFLICT,
    message,
    code,
  };
  return new ConflictException(body);
};

/**
 * The queue of vacancies. A user has one at a time in it, so serving the oldest
 * first is fair to everyone. The edits stay with their profile until the next
 * ones for it.
 */
@Injectable()
export class TailorQueue extends JobQueue {
  private usualMs = USUAL_MS;

  constructor(
    prisma: PrismaService,
    private readonly users: UsersService,
    entitlements: Entitlements,
    private readonly access: ProfileAccess,
  ) {
    super(prisma, entitlements, {
      type: TYPE,
      metric: 'aiActions',
      attemptMetric: 'aiAttempts',
      attemptsMax: ATTEMPTS_MAX,
      retryDelayMs: RETRY_DELAY_MS,
      waitMaxMs: DAY_MS,
      keptMs: RESULT_KEPT_MS,
    });
  }

  /**
   * Stores the texts and counts the use in one transaction. False when the user
   * has no such profile.
   */
  async add(account: Account, dto: CreateTailoringDto): Promise<boolean> {
    try {
      return await this.addJob(account, dto);
    } catch (error) {
      // The profile was deleted between the check and the insert
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        return false;
      }
      throw error;
    }
  }

  private addJob(
    account: Account,
    { profileId, updatedAt, vacancy, wishes, language }: CreateTailoringDto,
  ): Promise<boolean> {
    const { userId } = account;
    return this.prisma.$transaction(
      async (tx) => {
        await this.users.lockActive(tx, userId);
        const profile = await tx.profileData.findFirst({
          where: { ...(await this.access.editable(userId, tx)), id: profileId },
          select: { content: true, updatedAt: true },
        });
        if (!profile) return false;
        if (profile.updatedAt.getTime() !== new Date(updatedAt).getTime()) {
          throw conflict('PROFILE_CHANGED', 'The profile was changed since');
        }
        const mine = { createdById: userId, type: TYPE };
        if (
          await tx.job.count({ where: { ...mine, status: { in: ACTIVE } } })
        ) {
          throw conflict('TAILORING_RUNNING', 'Another vacancy is being read');
        }
        const use = await this.entitlements.spend(tx, account, 'aiActions');
        await this.entitlements.spend(tx, account, 'aiAttempts');
        // Last, so a refused user takes nothing from the others
        const { refusedUntil } = await this.entitlements.spendServiceWide(
          tx,
          'aiAttempts',
          SERVICE_TAILORINGS,
        );
        if (refusedUntil) throw new ServiceLimitReachedException(refusedUntil);
        await tx.job.deleteMany({
          where: { ...mine, profileDataId: profileId, status: { in: OVER } },
        });
        const input: ClaimedTailoring['input'] = {
          // Neither the photo nor the contacts have to be stored once more
          profile: profileForModel(profile.content),
          vacancy,
          wishes,
          language,
          profileUpdatedAt: profile.updatedAt.toISOString(),
        };
        await tx.job.create({
          data: {
            ...mine,
            fileName: '',
            profileDataId: profileId,
            input: input as Prisma.InputJsonObject,
            usePeriodStart: use.periodStart,
            limitsId: use.limitsId,
          },
          select: { id: true },
        });
        return true;
      },
      // Many requests at once wait for a connection instead of failing
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  /** The last request for a profile the user may still change. */
  async current(
    userId: string,
    profileId: string,
  ): Promise<TailoringJobDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: {
        createdById: userId,
        type: TYPE,
        profileDataId: profileId,
        profile: await this.access.editable(userId),
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true, problem: true, createdAt: true },
    });
    if (!job) return undefined;
    const { id, status, problem, createdAt } = job;
    return {
      id,
      status,
      ...(problem !== null && {
        problem: problem as TailoringProblem | 'FAILED',
      }),
      ...((status === JobStatus.QUEUED || status === JobStatus.RUNNING) && {
        secondsLeft: await this.secondsLeft({ id, status, createdAt }),
      }),
    };
  }

  /** Learns how long an answer takes, for `secondsLeft`. */
  tookMs(ms: number): void {
    this.usualMs += (ms - this.usualMs) / 5;
  }

  private async secondsLeft({
    id,
    status,
    createdAt,
  }: {
    id: string;
    status: JobStatus;
    createdAt: Date;
  }): Promise<number> {
    const ahead =
      status === JobStatus.RUNNING
        ? 0
        : await this.prisma.job.count({
            where: {
              type: TYPE,
              status: { in: ACTIVE },
              OR: [
                { createdAt: { lt: createdAt } },
                { createdAt, id: { lt: id } },
              ],
            },
          });
    const turns = Math.floor(ahead / CONCURRENT_TAILORINGS) + 1;
    return Math.ceil((turns * this.usualMs) / 1000);
  }

  async result(
    userId: string,
    id: string,
  ): Promise<StoredTailoring | undefined> {
    const job = await this.prisma.job.findFirst({
      where: {
        id,
        createdById: userId,
        type: TYPE,
        status: JobStatus.DONE,
        // A manager may be none any more
        profile: await this.access.editable(userId),
      },
      select: { result: true },
    });
    return job ? (job.result as StoredTailoring) : undefined;
  }

  /**
   * Takes the oldest request that waits, or whose worker died and let the lease
   * run out. `SKIP LOCKED` lets parallel workers take different ones.
   */
  async claim(): Promise<ClaimedTailoring | undefined> {
    const [job] = await this.prisma.$queryRaw<ClaimedTailoring[]>`
      UPDATE "Job"
      SET "status" = 'RUNNING',
          "attempts" = "attempts" + 1,
          "lockedUntil" = (now() AT TIME ZONE 'UTC')
            + ${LEASE_SECONDS}::int * interval '1 second'
      WHERE "id" = (
        SELECT "id" FROM "Job"
        WHERE "type" = 'TAILOR'
          AND "status" IN ('QUEUED', 'RUNNING')
          AND "attempts" < ${ATTEMPTS_MAX}::int
          AND ("lockedUntil" IS NULL
            OR "lockedUntil" < (now() AT TIME ZONE 'UTC'))
        ORDER BY "createdAt", "id"
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      )
      RETURNING "id", "attempts", "input"`;
    return job;
  }

  /** Stores the edits. False when the run had lost the job. */
  succeed(
    { input, ...run }: ClaimedTailoring,
    tailoring: Tailoring,
  ): Promise<boolean> {
    const { profileUpdatedAt } = input;
    const result: StoredTailoring = { ...tailoring, profileUpdatedAt };
    // A model may write what the database refuses, after it has been paid
    return this.finishDone(run, {
      result: storable(result) as Prisma.InputJsonObject,
    });
  }

  /** Ends the job without edits and gives the use back to the user. */
  fail(run: Run, problem: TailoringProblem | 'FAILED'): Promise<boolean> {
    return this.finishFailed(run, problem);
  }
}
