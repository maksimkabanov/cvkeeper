import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { lockCompany, managedBy, membershipOf } from '../access/membership';
import { ManagerRole, Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import type { ResumeLookDto } from '../resume-settings/resume-settings.dto';
import { giveLook } from './chosen-profiles.service';
import type { ChangedProfilesDto } from './dto/chosen-profiles.dto';
import type { CompanyLookDto } from './dto/company-look.dto';
import { lockProfiles } from './lock-profiles';
import { ProfileDataService, SAVE_WAIT } from './profile-data.service';

/** The look new profiles of a company start with. Its owner decides it. */
@Injectable()
export class CompanyLookService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profiles: ProfileDataService,
  ) {}

  async find(userId: string): Promise<CompanyLookDto> {
    const { look } = await this.prisma.organization.findUniqueOrThrow({
      where: { id: await managedBy(this.prisma, userId) },
      select: { look: true },
    });
    return { look: look as unknown as ResumeLookDto | null };
  }

  /** Profiles there are stay as they are, see `apply`. */
  async set(userId: string, { look }: CompanyLookDto): Promise<void> {
    await this.profiles.assertLook(look ?? undefined);
    await this.prisma.$transaction(async (tx) => {
      await tx.organization.update({
        where: { id: await lockOwned(tx, userId) },
        data: {
          look: look
            ? (JSON.parse(JSON.stringify(look)) as Prisma.InputJsonObject)
            : Prisma.DbNull,
        },
      });
    });
  }

  /** Gives the look to all profiles of the company; each keeps its language. */
  async apply(userId: string): Promise<ChangedProfilesDto> {
    return this.prisma.$transaction(async (tx) => {
      const organizationId = await lockOwned(tx, userId);
      const { look, profileData } = await tx.organization.findUniqueOrThrow({
        where: { id: organizationId },
        select: { look: true, profileData: { select: { id: true } } },
      });
      if (!look) throw new BadRequestException('The company has no look');
      const rows = await lockProfiles(
        tx,
        { organizationId },
        profileData.map(({ id }) => id),
      );
      const ids = rows.map(({ id }) => id);
      await giveLook(tx, ids, look as unknown as ResumeLookDto);
      return { profiles: ids.length };
    }, SAVE_WAIT);
  }
}

/** The company the user owns, true until the transaction ends. */
async function lockOwned(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<string> {
  const owned = async () => {
    const membership = await membershipOf(tx, userId);
    if (membership?.role !== ManagerRole.OWNER) {
      throw new ForbiddenException('Only the owner of a company may do this');
    }
    return membership.organizationId;
  };
  await lockCompany(tx, await owned());
  // The company may have been deleted during the wait
  return owned();
}
