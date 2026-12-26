import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { ProfileAccess } from '../access/profile-access';
import {
  Entitlements,
  SERVICE_LIMITS_ID,
} from '../entitlements/entitlements.service';
import { ServiceLimitReachedException } from '../entitlements/limit-reached';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { claimOldest, jobsAhead } from '../jobs/claim-oldest';
import { JobQueue, type Run } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import { storable } from '../storable-text';
import { UsersService } from '../users/users.service';
import type {
  TailoringConflictDto,
  TailoringWordingDto,
  WordAnswersDto,
} from './dto/tailoring.dto';
import { profileForModel } from './profile-for-model';
import {
  ATTEMPTS_MAX,
  RESULT_KEPT_MS,
  SERVICE_TAILORINGS,
  type StoredTailoring,
} from './tailor-queue';
import type { WordedAnswer, WordingInput } from './wording';

/** Requests one process sends to the model at the same time. */
export const CONCURRENT_WORDINGS = 2;

/** Longer than an answer may take (`TAILOR_TIMEOUT_MS`), with time to store it. */
const LEASE_SECONDS = 90;
const USUAL_MS = 5_000;
const TYPE = JobType.WORD_ANSWERS;

/** No period of a limit: the tailoring has paid for this too. */
const NO_USE = new Date(0);

type ForVersion = { profileUpdatedAt: string };

export type ClaimedWording = Run & { input: WordingInput & ForVersion };

type StoredWording = { texts: WordedAnswer[] } & ForVersion;

const conflict = (code: TailoringConflictDto['code'], message: string) => {
  const statusCode = HttpStatus.CONFLICT;
  const body: TailoringConflictDto = { statusCode, message, code };
  return new ConflictException(body);
};

/**
 * The answers to what a profile lacks, on their way to the model: one request
 * for each tailoring, which goes with it (`Job.tailoringId`). It uses no AI
 * action, so another one after a failure counts as an attempt of the user.
 */
@Injectable()
export class WordingQueue extends JobQueue {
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
      failuresCount: true,
      attemptsMax: ATTEMPTS_MAX,
      retryDelayMs: 5_000,
      waitMaxMs: 60 * 60 * 1000,
      keptMs: RESULT_KEPT_MS,
    });
  }

  /** False when the user has no such tailoring. */
  async add(
    account: Account,
    tailoringId: string,
    dto: WordAnswersDto,
  ): Promise<boolean> {
    try {
      return await this.addJob(account, tailoringId, dto);
    } catch (error) {
      // The tailoring was deleted between the check and the insert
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
    tailoringId: string,
    { updatedAt, answers }: WordAnswersDto,
  ): Promise<boolean> {
    const { userId } = account;
    return this.prisma.$transaction(
      async (tx) => {
        await this.users.lockActive(tx, userId);
        const tailoring = await tx.job.findFirst({
          where: {
            id: tailoringId,
            createdById: userId,
            type: JobType.TAILOR,
            status: JobStatus.DONE,
            profile: await this.access.tailorable(userId, tx),
          },
          select: {
            result: true,
            profileDataId: true,
            profile: { select: { content: true, updatedAt: true } },
            wording: { select: { id: true, status: true } },
          },
        });
        if (!tailoring?.profile) return false;
        if (!(await this.entitlements.mayTailor(account, tx))) {
          throw new ForbiddenException('The company does not offer it');
        }
        const { profile, wording } = tailoring;
        if (profile.updatedAt.getTime() !== new Date(updatedAt).getTime()) {
          throw conflict('PROFILE_CHANGED', 'The profile was changed since');
        }
        if (wording && wording.status !== JobStatus.FAILED) {
          throw conflict('ANSWERS_WORDED', 'The answers were worded already');
        }
        const input: ClaimedWording['input'] = {
          ...inputOf(
            answers,
            tailoring.result as StoredTailoring,
            profileForModel(profile.content),
          ),
          profileUpdatedAt: profile.updatedAt.toISOString(),
        };
        // Whose attempt is given back while the model is not paid for
        let limitsId = SERVICE_LIMITS_ID;
        let shareOfId: string | undefined;
        if (wording) {
          ({ limitsId, shareOfId } = await this.entitlements.spend(
            tx,
            account,
            'aiAttempts',
          ));
          await tx.job.deleteMany({ where: { id: wording.id } });
        }
        const { refusedUntil } = await this.entitlements.spendServiceWide(
          tx,
          'aiAttempts',
          SERVICE_TAILORINGS,
        );
        if (refusedUntil) throw new ServiceLimitReachedException(refusedUntil);
        await tx.job.create({
          data: {
            type: TYPE,
            createdById: userId,
            fileName: '',
            tailoringId,
            profileDataId: tailoring.profileDataId,
            input: input as Prisma.InputJsonObject,
            usePeriodStart: NO_USE,
            limitsId,
            shareOfId,
          },
          select: { id: true },
        });
        return true;
      },
      { maxWait: 15_000, timeout: 15_000 },
    );
  }

  /** How the answers of a tailoring go; the caller checks whose it is. */
  async of(tailoringId: string): Promise<TailoringWordingDto | undefined> {
    const job = await this.prisma.job.findUnique({
      where: { tailoringId },
      select: {
        id: true,
        status: true,
        result: true,
        createdAt: true,
        createdById: true,
      },
    });
    if (!job) return undefined;
    const { status } = job;
    if (status === JobStatus.DONE) {
      return { status, ...(job.result as StoredWording) };
    }
    if (status === JobStatus.FAILED) return { status, texts: [] };
    const ahead =
      status === JobStatus.QUEUED ? await jobsAhead(this.prisma, TYPE, job) : 0;
    const turns = Math.floor(ahead / CONCURRENT_WORDINGS) + 1;
    return { status, texts: [], secondsLeft: (turns * USUAL_MS) / 1000 };
  }

  claim(): Promise<ClaimedWording | undefined> {
    return claimOldest<ClaimedWording['input']>(this.prisma, TYPE, {
      attemptsMax: ATTEMPTS_MAX,
      leaseSeconds: LEASE_SECONDS,
    });
  }

  /** Stores the texts. False when the run had lost the job. */
  succeed(
    { input, ...run }: ClaimedWording,
    texts: WordedAnswer[],
  ): Promise<boolean> {
    const { profileUpdatedAt } = input;
    const result: StoredWording = { texts, profileUpdatedAt };
    return this.finishDone(run, {
      result: storable(result) as Prisma.InputJsonObject,
    });
  }

  fail(run: Run): Promise<boolean> {
    return this.finishFailed(run, 'FAILED');
  }
}

/** Only what the answers are about: neither the vacancy nor the whole profile. */
function inputOf(
  answers: WordAnswersDto['answers'],
  { vacancy }: StoredTailoring,
  profile: Record<string, unknown>,
): WordingInput {
  const entries: WordingInput['entries'] = {};
  const asked = answers.map(({ requirementId, path, text }) => {
    const requirement = vacancy.requirements.find(
      ({ id, status }) => id === requirementId && status === 'MISSING',
    );
    const [, section, index] = path.split('/');
    const entry = (profile[section] as unknown[] | undefined)?.[Number(index)];
    if (!requirement || typeof entry !== 'object' || entry === null) {
      throw new BadRequestException('No such requirement, job or project');
    }
    entries[path] = entry;
    return { requirementId, requirement: requirement.text, path, text };
  });
  return { entries, answers: asked };
}
