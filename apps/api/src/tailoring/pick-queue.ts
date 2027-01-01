import { BadRequestException, Injectable } from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { assertIndividual } from '../access/membership';
import { DAY_MS } from '../durations';
import { Entitlements } from '../entitlements/entitlements.service';
import { ServiceLimitReachedException } from '../entitlements/limit-reached';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { claimOldest, jobsAhead } from '../jobs/claim-oldest';
import { ACTIVE, JOB_TRANSACTION, JobQueue, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { storable } from '../storable-text';
import { UsersService } from '../users/users.service';
import { keepVacancy } from '../vacancies/keep-vacancy';
import type { CreatePickDto } from './dto/pick.dto';
import type { TailoringJobDto } from './dto/tailoring.dto';
import type { Picking, PickingInput } from './picking';
import { profileForModel } from './profile-for-model';
import type { TailoringProblem } from './resume-tailor';
import {
  ATTEMPTS_MAX,
  conflict,
  RESULT_KEPT_MS,
  SERVICE_TAILORINGS,
} from './tailor-queue';
import { textOf } from './tailoring-checks';

/** Histories one process sends to the model at the same time. */
export const CONCURRENT_PICKS = 2;

/** Longer than an answer may take (`TAILOR_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 90;
const USUAL_MS = 15_000;
const TYPE = JobType.PICK;

/** `updatedAt` of the history the places are of. */
type ForVersion = { experienceUpdatedAt: string };

export type ClaimedPick = Run & { input: PickingInput & ForVersion };

type StoredPicking = Picking & ForVersion;

/**
 * What of the history of a person suits a vacancy: one AI action, which also
 * pays for the first tailoring of the resume made of it (`Job.cover`).
 */
@Injectable()
export class PickQueue extends JobQueue {
  constructor(
    prisma: PrismaService,
    private readonly users: UsersService,
    entitlements: Entitlements,
  ) {
    super(prisma, entitlements, {
      type: TYPE,
      metric: 'aiActions',
      attemptMetric: 'aiAttempts',
      attemptsMax: ATTEMPTS_MAX,
      retryDelayMs: 15_000,
      waitMaxMs: DAY_MS,
      keptMs: RESULT_KEPT_MS,
    });
  }

  /** Stores the texts and counts the use in one transaction. */
  add(account: Account, { updatedAt, ...texts }: CreatePickDto): Promise<void> {
    const { userId } = account;
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      await assertIndividual(tx, userId);
      const history = await tx.experience.findUnique({
        where: { userId },
        select: { content: true, updatedAt: true },
      });
      if (history?.updatedAt.getTime() !== new Date(updatedAt).getTime()) {
        throw conflict('EXPERIENCE_CHANGED', 'The history was changed since');
      }
      const experience = profileForModel(history.content);
      if (!textOf(experience).trim()) {
        throw new BadRequestException('The history is empty');
      }
      const mine = { createdById: userId, type: TYPE };
      if (await tx.job.count({ where: { ...mine, status: { in: ACTIVE } } })) {
        throw conflict('PICK_RUNNING', 'Another vacancy is being read');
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
      // Those that are done stay: each may still pay for a tailoring
      await tx.job.deleteMany({ where: { ...mine, status: 'FAILED' } });
      // Only the last one is told about
      await tx.job.updateMany({
        where: { ...mine, seenAt: null },
        data: { seenAt: new Date() },
      });
      const input: ClaimedPick['input'] = {
        experience,
        ...texts,
        experienceUpdatedAt: history.updatedAt.toISOString(),
      };
      await tx.job.create({
        data: {
          ...mine,
          fileName: '',
          input: input as Prisma.InputJsonObject,
          usePeriodStart: use.periodStart,
          limitsId: use.limitsId,
        },
        select: { id: true },
      });
    }, JOB_TRANSACTION);
  }

  /** The last request of the user that they have not dismissed. */
  async current(createdById: string): Promise<TailoringJobDto | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { createdById, type: TYPE },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, status: true, problem: true, createdAt: true },
    });
    if (!job) return undefined;
    const { id, status, problem, createdAt } = job;
    const waits = status === JobStatus.QUEUED;
    const ahead = waits
      ? await jobsAhead(this.prisma, TYPE, { id, createdAt, createdById })
      : 0;
    const turns = Math.floor(ahead / CONCURRENT_PICKS) + 1;
    return {
      id,
      status,
      ...(problem !== null && {
        problem: problem as TailoringProblem | 'FAILED',
      }),
      ...((waits || status === JobStatus.RUNNING) && {
        secondsLeft: (turns * USUAL_MS) / 1000,
      }),
    };
  }

  async result(
    createdById: string,
    id: string,
  ): Promise<(StoredPicking & { vacancyId?: string }) | undefined> {
    const job = await this.prisma.job.findFirst({
      where: { id, createdById, type: TYPE, status: JobStatus.DONE },
      select: { result: true, vacancyId: true },
    });
    if (!job) return undefined;
    const { result, vacancyId } = job;
    return { ...(result as StoredPicking), ...(vacancyId && { vacancyId }) };
  }

  claim(): Promise<ClaimedPick | undefined> {
    return claimOldest<ClaimedPick['input']>(this.prisma, TYPE, {
      attemptsMax: ATTEMPTS_MAX,
      leaseSeconds: LEASE_SECONDS,
    });
  }

  /** Stores the picks. False when the run had lost the job. */
  succeed({ input, ...run }: ClaimedPick, picking: Picking): Promise<boolean> {
    const { experienceUpdatedAt, vacancy } = input;
    const result: StoredPicking = { ...picking, experienceUpdatedAt };
    return this.finishDone(
      run,
      { result: storable(result) as Prisma.InputJsonObject },
      (tx) => keepVacancy(tx, run.id, { ...picking.vacancy, text: vacancy }),
    );
  }

  /** Ends the job without picks and gives the use back to the user. */
  fail(run: Run, problem: TailoringProblem | 'FAILED'): Promise<boolean> {
    return this.finishFailed(run, problem);
  }
}
