import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { ProfileAccess } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { LinkAccess, Prisma } from '../generated/client';
import { escapeLike } from '../pagination/like-pattern';
import {
  afterCursor,
  LIST_ORDER,
  pageArgs,
  toPage,
} from '../pagination/pagination';
import { RendererClient } from '../prints/renderer-client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { isReferenceGone } from '../prisma-errors';
import {
  CreateResumeLinkDto,
  ResumeLinkDto,
  ResumeLinkPageDto,
  ResumeLinksQueryDto,
  SharedProfileDto,
  SharedProfilesDto,
  UpdateResumeLinkDto,
} from './dto/resume-link.dto';
import { HIDDEN_BY_DEFAULT, type HideablePart } from './hidden-parts';
import {
  assertTemplate,
  LOOK,
  lookOf,
  newCode,
  settingsToJson,
} from './link-parts';

const SHOWN = {
  id: true,
  code: true,
  access: true,
  hidden: true,
  anonymous: true,
  alias: true,
  ...LOOK,
  profileDataId: true,
  createdAt: true,
  updatedAt: true,
  createdById: true,
  createdBy: { select: { sharingBlockedAt: true } },
  profileData: {
    select: {
      title: true,
      look: true,
      employee: { select: { fullName: true } },
    },
  },
} satisfies Prisma.ResumeLinkSelect;

type ShownLink = Prisma.ResumeLinkGetPayload<{ select: typeof SHOWN }>;

/** The links of a user, or a whole company, to resumes. Readers go through `SharedResumesService`. */
@Injectable()
export class ResumeLinksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
    private readonly renderer: RendererClient,
    private readonly access: ProfileAccess,
  ) {}

  async create(
    account: Account,
    dto: CreateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    const { userId } = account;
    await assertTemplate(this.renderer, dto.templateId);
    const noProfile = () =>
      new BadRequestException(
        `profileDataId ${dto.profileDataId} is not profile data of this user`,
      );
    const making = this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      await this.users.assertMayShare(tx, account);
      await this.entitlements.assertLinkRoom(tx, account);
      const profile = await tx.profileData.findFirst({
        where: {
          ...(await this.access.editable(userId, tx)),
          id: dto.profileDataId,
        },
        select: { organizationId: true },
      });
      if (!profile) throw noProfile();
      if (dto.anonymous && !profile.organizationId) throw notOfCompany();
      return tx.resumeLink.create({
        data: {
          code: newCode(),
          profileDataId: dto.profileDataId,
          templateId: dto.templateId,
          settings: settingsToJson(dto.settings),
          followsProfile: dto.followsProfile,
          access: dto.access ?? LinkAccess.ANYONE,
          hidden: dto.hidden ?? HIDDEN_BY_DEFAULT,
          anonymous: dto.anonymous,
          alias: dto.alias,
          createdById: userId,
        },
        select: SHOWN,
      });
    });
    try {
      return toDto(await making, userId);
    } catch (error) {
      // The profile was deleted between the check and the insert
      if (isReferenceGone(error)) {
        throw noProfile();
      }
      throw error;
    }
  }

  /** A page of the links the user answers for, the latest change first. */
  async findPage(
    account: Account,
    query: ResumeLinksQueryDto,
  ): Promise<ResumeLinkPageDto> {
    const { userId } = account;
    const { limit, take, after } = pageArgs(query);
    const { items, nextCursor } = toPage(
      await this.prisma.resumeLink.findMany({
        where: {
          AND: [
            await this.access.links(userId),
            { profileDataId: query.profileDataId },
            ...wordsFound(query.q),
            afterCursor(after),
          ],
        },
        orderBy: LIST_ORDER,
        take,
        select: SHOWN,
      }),
      limit,
    );
    return {
      items: items.map((link) => toDto(link, userId)),
      nextCursor,
      blocked: await this.users.isSharingBlocked(account),
    };
  }

  /** Which of the profiles have links, and what their readers would see of a change. */
  async ofProfiles(
    userId: string,
    profileIds: string[],
  ): Promise<SharedProfilesDto> {
    const links = await this.prisma.resumeLink.findMany({
      where: {
        AND: [
          await this.access.links(userId),
          { profileDataId: { in: profileIds } },
        ],
      },
      select: {
        profileDataId: true,
        followsProfile: true,
        createdBy: { select: { sharingBlockedAt: true } },
      },
    });
    const shared = new Map<string, SharedProfileDto>();
    for (const { profileDataId, followsProfile, createdBy } of links) {
      const known = shared.get(profileDataId);
      const opens = createdBy.sharingBlockedAt === null;
      shared.set(profileDataId, {
        profileDataId,
        opens: opens || known?.opens === true,
        showsLook: (opens && followsProfile) || known?.showsLook === true,
      });
    }
    return { profiles: [...shared.values()] };
  }

  /**
   * Changes who reads the resume and how it looks. Who is stopped from sharing
   * changes only links of their own, which open for nobody.
   */
  async update(
    id: string,
    account: Account,
    dto: UpdateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    const { userId } = account;
    const { access, anonymous, alias, templateId, settings } = dto;
    // A look chosen for the link is its own from then on
    const followsProfile =
      dto.followsProfile ??
      (templateId !== undefined || settings !== undefined ? false : undefined);
    if (templateId !== undefined)
      await assertTemplate(this.renderer, templateId);
    return this.prisma.$transaction(async (tx) => {
      // Another manager may change it now: what each hides must add up
      await tx.$queryRaw`SELECT 1 FROM "ResumeLink" WHERE "id" = ${id} FOR NO KEY UPDATE`;
      const link = await tx.resumeLink.findFirst({
        where: { ...(await this.access.links(userId, tx)), id },
        select: {
          ...LOOK,
          hidden: true,
          createdById: true,
          profileData: { select: { organizationId: true, look: true } },
        },
      });
      if (!link) throw notFound(id);
      if (link.createdById !== userId) {
        await this.users.assertMayShare(tx, account);
      }
      if (anonymous && !link.profileData.organizationId) throw notOfCompany();
      // The part of the look that is not given stays as readers have it now
      const own =
        followsProfile === false ? lookOf(link, link.profileData) : undefined;
      const changed = await tx.resumeLink.update({
        where: { id },
        data: {
          access,
          hidden: hiddenAfter(link.hidden, dto),
          anonymous,
          alias,
          followsProfile,
          templateId: templateId ?? own?.templateId,
          ...((settings ?? own) && {
            settings: settingsToJson(settings ?? own?.settings),
          }),
        },
        select: SHOWN,
      });
      return toDto(changed, userId);
    });
  }

  /** Closes a link. Its address never works again. */
  async remove(id: string, userId: string): Promise<void> {
    const { count } = await this.prisma.resumeLink.deleteMany({
      where: { ...(await this.access.links(userId)), id },
    });
    if (count === 0) throw notFound(id);
  }
}

/** Every word is in the title of the profile or in the name of the employee. */
const wordsFound = (search = ''): Prisma.ResumeLinkWhereInput[] =>
  search
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const text = {
        contains: escapeLike(word),
        mode: Prisma.QueryMode.insensitive,
      };
      return {
        profileData: {
          OR: [{ title: text }, { employee: { fullName: text } }],
        },
      };
    });

/** The hidden parts after a change; undefined when it is not about them. */
function hiddenAfter(
  now: string[],
  { hidden, hide = [], show = [] }: UpdateResumeLinkDto,
): string[] | undefined {
  if (!hidden && hide.length === 0 && show.length === 0) return undefined;
  const after = new Set<string>([...(hidden ?? now), ...hide]);
  for (const part of show) after.delete(part);
  return [...after];
}

const notOfCompany = () =>
  new BadRequestException('Only a company sends anonymous resumes');

const notFound = (id: string) =>
  new NotFoundException(`Resume link with ID ${id} not found`);

function toDto(
  { profileData, hidden, createdById, createdBy, ...link }: ShownLink,
  userId: string,
): ResumeLinkDto {
  return {
    ...link,
    ...lookOf(link, profileData),
    mine: createdById === userId,
    opens: createdBy.sharingBlockedAt === null,
    hidden: hidden as HideablePart[],
    profileDataTitle: profileData.title,
    employeeName: profileData.employee?.fullName ?? null,
  };
}
