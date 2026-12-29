import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { ProfileAccess } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { ServiceLimitReachedException } from '../entitlements/limit-reached';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { claimOldest, jobsAhead } from '../jobs/claim-oldest';
import { ACTIVE, JobQueue, OVER, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { storable } from '../storable-text';
import { UsersService } from '../users/users.service';
import type {
  CreateLetterDto,
  LetterDto,
  LetterSummaryDto,
} from './dto/letter.dto';
import type { TailoringConflictDto } from './dto/tailoring.dto';
import type { Letter, LetterInput } from './letter';
import { profileForModel } from './profile-for-model';
import type { TailoringProblem } from './resume-tailor';
import { ATTEMPTS_MAX, SERVICE_TAILORINGS } from './tailor-queue';

/** Letters one process asks the model for at the same time. */
export const CONCURRENT_LETTERS = 2;

/** Longer than an answer may take (`TAILOR_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 90;
const USUAL_MS = 10_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Employers take weeks to answer. The privacy policy names it. */
export const LETTER_KEPT_MS = 30 * DAY_MS;

/** More than a plan allows in that time. */
const SHOWN_MAX = 100;

const TYPE = JobType.LETTER;

export type ClaimedLetter = Run & { input: LetterInput };

export type StoredLetter = Letter & { vacancyText: string };

/**
 * The queue of cover letters. A user has one at a time in it; those that are
 * written stay with their profile, several for each.
 */
@Injectable()
export class LetterQueue extends JobQueue {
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
      retryDelayMs: 15_000,
      waitMaxMs: DAY_MS,
      keptMs: LETTER_KEPT_MS,
    });
  }

  /**
   * Stores the texts and counts the use in one transaction. False when the user
   * has no such profile, or may only read it.
   */
  async add(account: Account, dto: CreateLetterDto): Promise<boolean> {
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
    { profileId, vacancy, wishes }: CreateLetterDto,
  ): Promise<boolean> {
    const createdById = account.userId;
    return this.prisma.$transaction(
      async (tx) => {
        await this.users.lockActive(tx, createdById);
        const profile = await tx.profileData.findFirst({
          where: {
            ...(await this.access.editable(createdById, tx)),
            id: profileId,
          },
          select: { content: true },
        });
        if (!profile) return false;
        const running = { createdById, type: TYPE, status: { in: ACTIVE } };
        if (await tx.job.count({ where: running })) {
          const body: TailoringConflictDto = {
            statusCode: HttpStatus.CONFLICT,
            message: 'Another letter is being written',
            code: 'TAILORING_RUNNING',
          };
          throw new ConflictException(body);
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
        const { basics } = profile.content as { basics?: { name?: string } };
        const sent = profileForModel(profile.content);
        const input: LetterInput = {
          // The name is for the signature only and is not sent
          profile: {
            ...sent,
            basics: { ...(sent.basics as object), name: basics?.name },
          },
          vacancy,
          wishes,
        };
        // A failure is told until the next request, not after it
        await tx.job.deleteMany({
          where: {
            createdById,
            type: TYPE,
            profileDataId: profileId,
            status: JobStatus.FAILED,
          },
        });
        await tx.job.create({
          data: {
            type: TYPE,
            createdById,
            profileDataId: profileId,
            fileName: '',
            input: input as Prisma.InputJsonObject,
            usePeriodStart: use.periodStart,
            limitsId: use.limitsId,
            shareOfId: use.shareOfId,
          },
          select: { id: true },
        });
        return true;
      },
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  /** The letters of a user for a profile they may still change, newest first. */
  async of(userId: string, profileId: string): Promise<LetterSummaryDto[]> {
    const jobs = await this.prisma.job.findMany({
      where: { ...(await this.mine(userId)), profileDataId: profileId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: SHOWN_MAX,
      select: {
        id: true,
        status: true,
        problem: true,
        createdAt: true,
      },
    });
    // In SQL: the app asks every two seconds, and a letter keeps its vacancy
    const rows = await this.prisma.$queryRaw<
      { id: string; title: string; company: string }[]
    >`
      SELECT "id", "result" ->> 'title' AS "title",
        "result" ->> 'company' AS "company"
      FROM "Job"
      WHERE "id" = ANY(${jobs.map(({ id }) => id)}) AND "status" = 'DONE'`;
    const letters = new Map(rows.map(({ id, ...letter }) => [id, letter]));
    return Promise.all(
      jobs.map(async ({ id, status, problem, createdAt }) => {
        return {
          id,
          status,
          createdAt,
          ...letters.get(id),
          ...(problem !== null && {
            problem: problem as TailoringProblem | 'FAILED',
          }),
          ...((status === JobStatus.QUEUED || status === JobStatus.RUNNING) && {
            secondsLeft: await this.secondsLeft(status, {
              id,
              createdAt,
              createdById: userId,
            }),
          }),
        };
      }),
    );
  }

  private async mine(userId: string) {
    return {
      createdById: userId,
      type: TYPE,
      // A manager may be none any more
      profile: await this.access.editable(userId),
    } satisfies Prisma.JobWhereInput;
  }

  private async secondsLeft(
    status: JobStatus,
    job: { id: string; createdAt: Date; createdById: string },
  ): Promise<number> {
    const ahead =
      status === JobStatus.RUNNING
        ? 0
        : await jobsAhead(this.prisma, TYPE, job);
    const turns = Math.floor(ahead / CONCURRENT_LETTERS) + 1;
    return (turns * USUAL_MS) / 1000;
  }

  async letter(userId: string, id: string): Promise<LetterDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { ...(await this.mine(userId)), id, status: JobStatus.DONE },
      select: { result: true },
    });
    if (!job) return undefined;
    const { vacancyText: _text, ...letter } = job.result as StoredLetter;
    return { id, ...letter };
  }

  /** Keeps what the user made of a letter. False when there is no such letter. */
  async change(userId: string, id: string, text: string): Promise<boolean> {
    const where = {
      ...(await this.mine(userId)),
      id,
      status: JobStatus.DONE,
    };
    const job = await this.prisma.job.findFirst({
      where,
      select: { result: true },
    });
    if (!job) return false;
    const result = { ...(job.result as StoredLetter), text };
    const { count } = await this.prisma.job.updateMany({
      where,
      data: { result },
    });
    return count > 0;
  }

  /**
   * What the user asked about last, for edits or a letter: nobody pastes a
   * vacancy twice. Nothing after a failure, rather than an earlier vacancy.
   */
  async lastVacancy(userId: string): Promise<string> {
    const job = await this.prisma.job.findFirst({
      where: {
        createdById: userId,
        type: { in: [JobType.TAILOR, TYPE] },
        status: { in: OVER },
      },
      orderBy: { createdAt: 'desc' },
      select: { result: true },
    });
    const result = job?.result as { vacancyText?: string } | null | undefined;
    return result?.vacancyText ?? '';
  }

  claim(): Promise<ClaimedLetter | undefined> {
    return claimOldest<LetterInput>(this.prisma, TYPE, {
      attemptsMax: ATTEMPTS_MAX,
      leaseSeconds: LEASE_SECONDS,
    });
  }

  /** Stores the letter. False when the run had lost the job. */
  succeed({ input, ...run }: ClaimedLetter, letter: Letter): Promise<boolean> {
    const result: StoredLetter = { ...letter, vacancyText: input.vacancy };
    return this.finishDone(run, {
      result: storable(result) as Prisma.InputJsonObject,
    });
  }

  /** Ends the job without a letter and gives the use back to the user. */
  fail(run: Run, problem: TailoringProblem | 'FAILED'): Promise<boolean> {
    return this.finishFailed(run, problem);
  }
}
