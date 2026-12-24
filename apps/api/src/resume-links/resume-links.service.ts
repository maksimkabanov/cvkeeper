import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import { ProfileAccess } from '../access/profile-access';
import { Entitlements } from '../entitlements/entitlements.service';
import { LinkAccess, Prisma } from '../generated/client';
import {
  afterCursor,
  LIST_ORDER,
  pageArgs,
  toPage,
} from '../pagination/pagination';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import { PrismaService } from '../prisma.service';
import type { ResumeSettingsDto } from '../resume-settings/resume-settings.dto';
import { UsersService } from '../users/users.service';
import {
  CreateResumeLinkDto,
  ResumeLinkDto,
  ResumeLinkPageDto,
  ResumeLinksQueryDto,
  UpdateResumeLinkDto,
} from './dto/resume-link.dto';
import { HIDDEN_BY_DEFAULT, type HideablePart } from './hidden-parts';

/** 128 random bits: the address is the only key to a resume open to anyone. */
const newCode = () => randomBytes(16).toString('base64url');

/** The validated settings as plain JSON with only the given fields. */
const settingsToJson = (settings: ResumeSettingsDto = {}) =>
  JSON.parse(JSON.stringify(settings)) as Prisma.InputJsonObject;

const SHOWN = {
  id: true,
  code: true,
  access: true,
  hidden: true,
  anonymous: true,
  alias: true,
  templateId: true,
  settings: true,
  profileDataId: true,
  createdAt: true,
  updatedAt: true,
  createdById: true,
  createdBy: { select: { sharingBlockedAt: true } },
  profileData: { select: { title: true } },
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
    await this.assertTemplate(dto.templateId);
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
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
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
        where: { ...(await this.access.links(userId)), ...afterCursor(after) },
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
    if (templateId !== undefined) await this.assertTemplate(templateId);
    return this.prisma.$transaction(async (tx) => {
      // Another manager may change it now: what each hides must add up
      await tx.$queryRaw`SELECT 1 FROM "ResumeLink" WHERE "id" = ${id} FOR NO KEY UPDATE`;
      const link = await tx.resumeLink.findFirst({
        where: { ...(await this.access.links(userId, tx)), id },
        select: {
          hidden: true,
          createdById: true,
          profileData: { select: { organizationId: true } },
        },
      });
      if (!link) throw notFound(id);
      if (link.createdById !== userId) {
        await this.users.assertMayShare(tx, account);
      }
      if (anonymous && !link.profileData.organizationId) throw notOfCompany();
      const changed = await tx.resumeLink.update({
        where: { id },
        data: {
          access,
          hidden: hiddenAfter(link.hidden, dto),
          anonymous,
          alias,
          templateId,
          ...(settings !== undefined && { settings: settingsToJson(settings) }),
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

  /**
   * Refuses a template the renderer does not know: the link would be sent out
   * and never open.
   */
  private async assertTemplate(templateId: string): Promise<void> {
    try {
      await this.renderer.sharedPage({ templateId, settings: {}, data: {} });
    } catch (error) {
      if (error instanceof RendererRefusal) {
        throw error.final
          ? new BadRequestException(`There is no template ${templateId}`)
          : new ServiceUnavailableException('Templates cannot be checked now', {
              cause: error,
            });
      }
      throw error;
    }
  }
}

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
  { profileData, settings, hidden, createdById, createdBy, ...link }: ShownLink,
  userId: string,
): ResumeLinkDto {
  return {
    ...link,
    mine: createdById === userId,
    opens: createdBy.sharingBlockedAt === null,
    hidden: hidden as HideablePart[],
    settings: settings as ResumeSettingsDto,
    profileDataTitle: profileData.title,
  };
}
