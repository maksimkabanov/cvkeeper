import { Injectable } from '@nestjs/common';
import { membershipOf } from '../access/membership';
import { ProfileAccess } from '../access/profile-access';
import { companiesEnabled } from '../companies/companies-enabled';
import { JobStatus, JobType } from '../generated/client';
import { ACTIVE, OVER } from '../jobs/job-queue';
import { PrismaService } from '../prisma.service';
import {
  TAILORINGS_SHOWN,
  type WaitingResultsDto,
  type WaitingUploadsDto,
} from './waiting-results.dto';

/** What a user was promised to find later, so every page can lead to it. */
@Injectable()
export class WaitingResultsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
  ) {}

  async of(userId: string): Promise<WaitingResultsDto> {
    const [file, pick, tailorings, letters, uploads] = await Promise.all([
      this.prisma.job.findFirst({
        where: {
          createdById: userId,
          organizationId: null,
          type: JobType.PARSE,
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, status: true },
      }),
      this.prisma.job.findFirst({
        where: { createdById: userId, type: JobType.PICK, seenAt: null },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { id: true, status: true },
      }),
      this.forProfiles(userId, JobType.TAILOR),
      this.forProfiles(userId, JobType.LETTER),
      this.uploads(userId),
    ]);
    return {
      ...(file && { import: file }),
      ...(pick && { pick }),
      tailorings,
      ...(letters.length > 0 && { letters }),
      ...(uploads && { uploads }),
    };
  }

  private async forProfiles(
    userId: string,
    type: JobType,
  ): Promise<WaitingResultsDto['tailorings']> {
    const jobs = await this.prisma.job.findMany({
      where: {
        createdById: userId,
        type,
        seenAt: null,
        profile: await this.access.tailorable(userId),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: TAILORINGS_SHOWN,
      select: {
        id: true,
        status: true,
        profile: {
          select: {
            id: true,
            title: true,
            employee: { select: { fullName: true } },
          },
        },
      },
    });
    return jobs.flatMap(({ profile, ...job }) =>
      profile
        ? [
            {
              ...job,
              profile: {
                ...profile,
                employee: profile.employee?.fullName ?? null,
              },
            },
          ]
        : [],
    );
  }

  private async uploads(
    userId: string,
  ): Promise<WaitingUploadsDto | undefined> {
    if (!companiesEnabled()) return undefined;
    const membership = await membershipOf(this.prisma, userId);
    if (!membership?.role) return undefined;
    const { organizationId } = membership;
    const count = (status: JobStatus[]) =>
      this.prisma.job.count({
        where: { organizationId, type: JobType.PARSE, status: { in: status } },
      });
    const [reading, ready, failed] = await Promise.all([
      count(ACTIVE),
      count([JobStatus.DONE]),
      count([JobStatus.FAILED]),
    ]);
    return { reading, ready, failed };
  }

  /** Leaves out what is not over, or not of the user. */
  async see(userId: string, ids: string[]): Promise<void> {
    await this.prisma.job.updateMany({
      where: {
        id: { in: ids },
        createdById: userId,
        type: { in: [JobType.TAILOR, JobType.LETTER, JobType.PICK] },
        status: { in: OVER },
        seenAt: null,
      },
      data: { seenAt: new Date() },
    });
  }
}
