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
  PageQueryDto,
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
  profileData: { select: { title: true } },
} satisfies Prisma.ResumeLinkSelect;

type ShownLink = Prisma.ResumeLinkGetPayload<{ select: typeof SHOWN }>;

/** The links of a user to their resumes. Readers go through `SharedResumesService`. */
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
      return toDto(await making);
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

  /** A page of the user's links, the latest change first. */
  async findPage(
    account: Account,
    query: PageQueryDto,
  ): Promise<ResumeLinkPageDto> {
    const { userId } = account;
    const { limit, take, after } = pageArgs(query);
    const { items, nextCursor } = toPage(
      await this.prisma.resumeLink.findMany({
        where: { createdById: userId, ...afterCursor(after) },
        orderBy: LIST_ORDER,
        take,
        select: SHOWN,
      }),
      limit,
    );
    return {
      items: items.map(toDto),
      nextCursor,
      blocked: await this.users.isSharingBlocked(account),
    };
  }

  /** Changes who reads the resume and how it looks. */
  async update(
    id: string,
    userId: string,
    dto: UpdateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    const { access, hidden, anonymous, alias, templateId, settings } = dto;
    if (templateId !== undefined) await this.assertTemplate(templateId);
    const [link] = await this.prisma.resumeLink.updateManyAndReturn({
      where: {
        id,
        createdById: userId,
        ...(anonymous && { profileData: { organizationId: { not: null } } }),
      },
      data: {
        access,
        hidden,
        anonymous,
        alias,
        templateId,
        ...(settings !== undefined && { settings: settingsToJson(settings) }),
      },
      select: SHOWN,
    });
    if (link) return toDto(link);
    const mine = anonymous && { id, createdById: userId };
    throw mine && (await this.prisma.resumeLink.count({ where: mine }))
      ? notOfCompany()
      : notFound(id);
  }

  /** Closes a link. Its address never works again. */
  async remove(id: string, userId: string): Promise<void> {
    const { count } = await this.prisma.resumeLink.deleteMany({
      where: { id, createdById: userId },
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

const notOfCompany = () =>
  new BadRequestException('Only a company sends anonymous resumes');

const notFound = (id: string) =>
  new NotFoundException(`Resume link with ID ${id} not found`);

function toDto({
  profileData,
  settings,
  hidden,
  ...link
}: ShownLink): ResumeLinkDto {
  return {
    ...link,
    hidden: hidden as HideablePart[],
    settings: settings as ResumeSettingsDto,
    profileDataTitle: profileData.title,
  };
}
