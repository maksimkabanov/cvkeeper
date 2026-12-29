import {
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { managedBy } from '../access/membership';
import { ProfileAccess } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { ServiceLimitReachedException } from '../entitlements/limit-reached';
import type { FlowLimit } from '../entitlements/plans';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { claimOldest, jobsAhead } from '../jobs/claim-oldest';
import { ACTIVE, JobQueue, OVER, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { storable } from '../storable-text';
import { UsersService } from '../users/users.service';
import type {
  CreateTailoringDto,
  CreateTailoringsDto,
  ProfileTailoringDto,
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

/**
 * Up to which of them many resumes at once are taken: the rest of the day is
 * for people, as with `COMPANY_SERVICE_READS`.
 */
export const COMPANY_SERVICE_TAILORINGS: FlowLimit = {
  ...SERVICE_TAILORINGS,
  limit: 150,
};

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

/** Of the last requests of a user a page shows so many. */
const RECENT_MAX = 30;

const TYPE = JobType.TAILOR;

/** `updatedAt` of the profile the edits are made for. */
type ForVersion = { profileUpdatedAt: string };

export type ClaimedTailoring = Run & { input: TailoringInput & ForVersion };

/** `vacancyText`: for the next request about the same vacancy, see `LetterQueue.lastVacancy`. */
export type StoredTailoring = Tailoring & ForVersion & { vacancyText?: string };

const conflict = (code: TailoringConflictDto['code'], message: string) => {
  const body: TailoringConflictDto = {
    statusCode: HttpStatus.CONFLICT,
    message,
    code,
  };
  return new ConflictException(body);
};

/** The texts of a request besides the profile. */
type Texts = Pick<CreateTailoringDto, 'vacancy' | 'wishes' | 'language'>;

type JobRow = {
  id: string;
  status: JobStatus;
  problem: string | null;
  createdAt: Date;
};

const JOB = {
  id: true,
  status: true,
  problem: true,
  createdAt: true,
} satisfies Prisma.JobSelect;

/** Many requests at once wait for a connection instead of failing. */
const TRANSACTION = { maxWait: 15_000, timeout: 15_000 };

/**
 * The queue of vacancies. A user has one at a time in it, a manager of a company
 * one for many profiles: users take turns, see `claimOldest`. The edits stay with their profile until the next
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
  add(account: Account, dto: CreateTailoringDto): Promise<boolean> {
    return this.unlessDeleted(() => this.addJob(account, dto));
  }

  /**
   * The same for many profiles of a company at once, each as it is saved now: all
   * of them or none. False when one of them is not there.
   */
  addMany(account: Account, dto: CreateTailoringsDto): Promise<boolean> {
    return this.unlessDeleted(() => this.addJobs(account, dto));
  }

  private async unlessDeleted(add: () => Promise<boolean>): Promise<boolean> {
    try {
      return await add();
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
    { profileId, updatedAt, ...texts }: CreateTailoringDto,
  ): Promise<boolean> {
    const { userId } = account;
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const profile = await tx.profileData.findFirst({
        where: { ...(await this.access.tailorable(userId, tx)), id: profileId },
        select: { id: true, content: true, updatedAt: true },
      });
      if (!profile) return false;
      if (!(await this.entitlements.mayTailor(account, tx))) {
        throw new ForbiddenException('The company does not offer it');
      }
      if (profile.updatedAt.getTime() !== new Date(updatedAt).getTime()) {
        throw conflict('PROFILE_CHANGED', 'The profile was changed since');
      }
      await this.assertNoneRuns(tx, userId);
      await this.store(tx, account, profile, texts, SERVICE_TAILORINGS);
      return true;
    }, TRANSACTION);
  }

  private addJobs(
    account: Account,
    { profileIds, ...texts }: CreateTailoringsDto,
  ): Promise<boolean> {
    const { userId } = account;
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      await managedBy(tx, userId);
      const profiles = await tx.profileData.findMany({
        where: {
          AND: [
            await this.access.editable(userId, tx),
            { id: { in: profileIds } },
          ],
        },
        select: { id: true, content: true, updatedAt: true },
      });
      if (profiles.length !== profileIds.length) return false;
      await this.assertNoneRuns(tx, userId);
      for (const profile of profiles) {
        await this.store(
          tx,
          account,
          profile,
          texts,
          COMPANY_SERVICE_TAILORINGS,
        );
      }
      return true;
    }, TRANSACTION);
  }

  private async assertNoneRuns(
    tx: Prisma.TransactionClient,
    createdById: string,
  ): Promise<void> {
    const where = { createdById, type: TYPE, status: { in: ACTIVE } };
    if (await tx.job.count({ where })) {
      throw conflict('TAILORING_RUNNING', 'Another vacancy is being read');
    }
  }

  /** Counts one use and stores the texts in place of the last edits. */
  private async store(
    tx: Prisma.TransactionClient,
    account: Account,
    profile: { id: string; content: Prisma.JsonValue; updatedAt: Date },
    texts: Texts,
    ofService: FlowLimit,
  ): Promise<void> {
    const mine = {
      createdById: account.userId,
      type: TYPE,
      profileDataId: profile.id,
    };
    const use = await this.entitlements.spend(tx, account, 'aiActions');
    await this.entitlements.spend(tx, account, 'aiAttempts');
    // Last, so a refused user takes nothing from the others
    const { refusedUntil } = await this.entitlements.spendServiceWide(
      tx,
      'aiAttempts',
      ofService,
    );
    if (refusedUntil) throw new ServiceLimitReachedException(refusedUntil);
    await tx.job.deleteMany({ where: { ...mine, status: { in: OVER } } });
    const input: ClaimedTailoring['input'] = {
      // Neither the photo nor the contacts have to be stored once more
      profile: profileForModel(profile.content),
      ...texts,
      profileUpdatedAt: profile.updatedAt.toISOString(),
    };
    await tx.job.create({
      data: {
        ...mine,
        fileName: '',
        input: input as Prisma.InputJsonObject,
        usePeriodStart: use.periodStart,
        limitsId: use.limitsId,
        shareOfId: use.shareOfId,
      },
      select: { id: true },
    });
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
        profile: await this.access.tailorable(userId),
      },
      orderBy: { createdAt: 'desc' },
      select: JOB,
    });
    return job ? this.stateOf(userId, job) : undefined;
  }

  /** The last requests of a user for profiles they may still change, newest first. */
  async recent(userId: string): Promise<ProfileTailoringDto[]> {
    const jobs = await this.prisma.job.findMany({
      where: {
        createdById: userId,
        type: TYPE,
        profile: await this.access.tailorable(userId),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: RECENT_MAX,
      select: {
        ...JOB,
        profile: {
          select: {
            id: true,
            title: true,
            project: true,
            employee: { select: { id: true, fullName: true } },
          },
        },
      },
    });
    // In SQL, as the documents with their photos are large
    const ids = jobs.flatMap(({ profile }) => profile?.id ?? []);
    const rows = await this.prisma.$queryRaw<
      { id: string; name: string | null }[]
    >`
      SELECT "id", "content" #>> '{basics,name}' AS "name"
      FROM "ProfileData" WHERE "id" = ANY(${ids})`;
    const names = new Map(rows.map(({ id, name }) => [id, name]));
    const done = await this.prisma.$queryRaw<
      { id: string; vacancy: string; edits: number }[]
    >`
      SELECT "id", "result" #>> '{vacancy,title}' AS "vacancy",
        jsonb_array_length("result" -> 'edits') AS "edits"
      FROM "Job"
      WHERE "id" = ANY(${jobs.map(({ id }) => id)}) AND "status" = 'DONE'`;
    const results = new Map(done.map(({ id, ...result }) => [id, result]));
    return Promise.all(
      jobs.flatMap(({ profile, ...job }) => {
        if (!profile) return [];
        return [
          this.stateOf(userId, job).then((state) => ({
            ...state,
            profile: { ...profile, name: names.get(profile.id) ?? '' },
            ...results.get(job.id),
          })),
        ];
      }),
    );
  }

  private async stateOf(
    createdById: string,
    { id, status, problem, createdAt }: JobRow,
  ): Promise<TailoringJobDto> {
    return {
      id,
      status,
      ...(problem !== null && {
        problem: problem as TailoringProblem | 'FAILED',
      }),
      ...((status === JobStatus.QUEUED || status === JobStatus.RUNNING) && {
        secondsLeft: await this.secondsLeft({
          id,
          status,
          createdAt,
          createdById,
        }),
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
    createdById,
  }: Omit<JobRow, 'problem'> & { createdById: string }): Promise<number> {
    const ahead =
      status === JobStatus.RUNNING
        ? 0
        : await jobsAhead(this.prisma, TYPE, { id, createdAt, createdById });
    const turns = Math.floor(ahead / CONCURRENT_TAILORINGS) + 1;
    return Math.ceil((turns * this.usualMs) / 1000);
  }

  async result(
    userId: string,
    id: string,
  ): Promise<(Tailoring & ForVersion) | undefined> {
    const job = await this.prisma.job.findFirst({
      where: {
        id,
        createdById: userId,
        type: TYPE,
        status: JobStatus.DONE,
        // A manager may be none any more
        profile: await this.access.tailorable(userId),
      },
      select: { result: true },
    });
    if (!job) return undefined;
    const { vacancyText: _text, ...edits } = job.result as StoredTailoring;
    return edits;
  }

  claim(): Promise<ClaimedTailoring | undefined> {
    return claimOldest<ClaimedTailoring['input']>(this.prisma, TYPE, {
      attemptsMax: ATTEMPTS_MAX,
      leaseSeconds: LEASE_SECONDS,
    });
  }

  /** Stores the edits. False when the run had lost the job. */
  succeed(
    { input, ...run }: ClaimedTailoring,
    tailoring: Tailoring,
  ): Promise<boolean> {
    const { profileUpdatedAt, vacancy: vacancyText } = input;
    const result: StoredTailoring = {
      ...tailoring,
      profileUpdatedAt,
      vacancyText,
    };
    // A model may write what the database refuses, after it has been paid
    return this.finishDone(run, {
      result: storable(result) as Prisma.InputJsonObject,
    });
  }

  /**
   * Forgets the edits, but not the vacancy: who has saved them may want a letter
   * next. Without its profile no other query finds the job, and it expires.
   */
  override async dismiss(userId: string, id: string): Promise<boolean> {
    const edited = {
      id,
      createdById: userId,
      type: TYPE,
      status: JobStatus.DONE,
      profileDataId: { not: null },
    };
    const job = await this.prisma.job.findFirst({
      where: edited,
      select: { result: true },
    });
    const vacancyText = (job?.result as StoredTailoring | undefined)
      ?.vacancyText;
    if (vacancyText === undefined) return super.dismiss(userId, id);
    const [{ count }] = await this.prisma.$transaction([
      this.prisma.job.updateMany({
        where: edited,
        data: { result: { vacancyText }, profileDataId: null },
      }),
      this.prisma.job.deleteMany({ where: { tailoringId: id } }),
    ]);
    return count > 0;
  }

  /** Ends the job without edits and gives the use back to the user. */
  fail(run: Run, problem: TailoringProblem | 'FAILED'): Promise<boolean> {
    return this.finishFailed(run, problem);
  }
}
