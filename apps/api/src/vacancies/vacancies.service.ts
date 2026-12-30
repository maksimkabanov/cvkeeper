import { Injectable, NotFoundException } from '@nestjs/common';
import { ProfileAccess } from '../access/profile-access';
import { JobStatus, JobType, Prisma } from '../generated/client';
import { everyWord } from '../pagination/like-pattern';
import {
  decodePosition,
  encodePosition,
  PAGE_LIMIT_DEFAULT,
  type SearchPageQueryDto,
} from '../pagination/pagination';
import { isReferenceGone } from '../prisma-errors';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import type {
  KeptVacancyDto,
  VacancyPageDto,
  VacancySummaryDto,
} from './vacancies.dto';

/** Of one vacancy a list names so many profiles and so many jobs. */
const NAMED_MAX = 20;
/** One more tells whether these are all. */
const TAKE = NAMED_MAX + 1;

/** The vacancies of a user. `keepVacancy` adds them; nobody else sees them, also in a company. */
@Injectable()
export class VacanciesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly access: ProfileAccess,
  ) {}

  async page(
    userId: string,
    query: SearchPageQueryDto,
  ): Promise<VacancyPageDto> {
    const limit = query.limit ?? PAGE_LIMIT_DEFAULT;
    const after =
      query.cursor === undefined ? undefined : decodePosition(query.cursor);
    const rows = await this.prisma.vacancy.findMany({
      where: {
        userId,
        ...(after && {
          OR: [
            { usedAt: { lt: after.time } },
            { usedAt: after.time, id: { lt: after.id } },
          ],
        }),
        AND: everyWord(query.q, (word) => ({
          OR: [{ title: word }, { company: word }],
        })),
      },
      orderBy: [{ usedAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      select: await this.summary(userId),
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map(toSummary),
      nextCursor:
        rows.length > limit && last
          ? encodePosition(last.usedAt, last.id)
          : null,
    };
  }

  async one(userId: string, id: string): Promise<KeptVacancyDto> {
    const vacancy = await this.prisma.vacancy.findFirst({
      where: { id, userId },
      select: { ...(await this.summary(userId)), text: true },
    });
    if (!vacancy) throw new NotFoundException();
    return { ...toSummary(vacancy), text: vacancy.text };
  }

  /** Its letters stay with their profiles until their own time. */
  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.$transaction(async (tx) => {
      // Before the vacancy with its jobs, as the deletion of the account does
      await this.users.lockActive(tx, userId);
      return tx.vacancy.deleteMany({ where: { id, userId } });
    });
    if (count === 0) throw new NotFoundException();
  }

  /** Remembers that the edits for a vacancy were saved into a profile. */
  async addProfile(
    userId: string,
    id: string,
    profileDataId: string,
  ): Promise<void> {
    const add = this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const profile = await tx.profileData.findFirst({
        where: {
          ...(await this.access.editable(userId, tx)),
          id: profileDataId,
        },
        select: { id: true },
      });
      const vacancy = await tx.vacancy.findFirst({
        where: { id, userId },
        select: { id: true },
      });
      if (!profile || !vacancy) throw new NotFoundException();
      const savedAt = new Date();
      await tx.vacancyProfile.upsert({
        where: { vacancyId_profileDataId: { vacancyId: id, profileDataId } },
        create: { vacancyId: id, profileDataId, savedAt },
        update: { savedAt },
      });
    });
    await add.catch((error: unknown) => {
      // One of them was deleted between the check and the insert
      if (isReferenceGone(error)) throw new NotFoundException();
      throw error;
    });
  }

  /** Names only profiles the user may still use: a manager may be none any more. */
  private async summary(userId: string) {
    const [editable, tailorable] = await Promise.all([
      this.access.editable(userId),
      this.access.tailorable(userId),
    ]);
    return {
      id: true,
      title: true,
      company: true,
      createdAt: true,
      usedAt: true,
      profiles: {
        where: { profile: editable },
        orderBy: { savedAt: 'desc' },
        take: TAKE,
        select: {
          profile: { select: { id: true, title: true, project: true } },
        },
      },
      jobs: {
        where: {
          status: JobStatus.DONE,
          OR: [
            { type: JobType.TAILOR, profile: tailorable },
            { type: JobType.LETTER, profile: editable },
          ],
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: TAKE,
        select: {
          id: true,
          type: true,
          profile: { select: { id: true, title: true } },
        },
      },
    } satisfies Prisma.VacancySelect;
  }
}

type SummaryRow = Prisma.VacancyGetPayload<{
  select: Awaited<ReturnType<VacanciesService['summary']>>;
}>;

function toSummary(row: SummaryRow): VacancySummaryDto {
  const { id, title, company, createdAt, usedAt } = row;
  const profiles = row.profiles.slice(0, NAMED_MAX);
  const jobs = row.jobs.slice(0, NAMED_MAX);
  const of = (type: JobType) =>
    jobs.flatMap((job) =>
      job.type === type && job.profile
        ? [
            {
              id: job.id,
              profileId: job.profile.id,
              profileTitle: job.profile.title,
            },
          ]
        : [],
    );
  return {
    id,
    title,
    company,
    createdAt,
    usedAt,
    profiles: profiles.map(({ profile }) => profile),
    tailorings: of(JobType.TAILOR).map(({ profileId, profileTitle }) => ({
      profileId,
      profileTitle,
    })),
    letters: of(JobType.LETTER),
    more: row.profiles.length > NAMED_MAX || row.jobs.length > NAMED_MAX,
  };
}
