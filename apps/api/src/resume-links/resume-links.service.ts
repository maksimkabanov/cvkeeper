import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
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
import type { ResumeSettingsDto } from '../resumes/dto/resume-settings.dto';
import { settingsToJson } from '../resumes/resumes.service';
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

/** Everything but the copy of the profile, which may hold a photo. */
const SHOWN = {
  id: true,
  code: true,
  access: true,
  hidden: true,
  templateId: true,
  settings: true,
  profileDataId: true,
  publishedAt: true,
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
      await this.entitlements.assertLinkRoom(tx, userId);
      const profile = await tx.profileData.findFirst({
        where: { id: dto.profileDataId, createdById: userId },
        select: { content: true },
      });
      if (!profile) throw noProfile();
      return tx.resumeLink.create({
        data: {
          code: newCode(),
          profileDataId: dto.profileDataId,
          content: profile.content ?? {},
          templateId: dto.templateId,
          settings: settingsToJson(dto.settings),
          access: dto.access ?? LinkAccess.ANYONE,
          hidden: dto.hidden ?? HIDDEN_BY_DEFAULT,
          createdById: userId,
        },
        select: SHOWN,
      });
    });
    try {
      return await this.present(await making);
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
    const outdated = await this.outdatedOf(items);
    return {
      items: items.map((link) => toDto(link, outdated.has(link.id))),
      nextCursor,
      blocked: await this.users.isSharingBlocked(account),
    };
  }

  /** Changes who reads the resume and how it looks, not the copy. */
  async update(
    id: string,
    userId: string,
    dto: UpdateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    const { access, hidden, templateId, settings } = dto;
    if (templateId !== undefined) await this.assertTemplate(templateId);
    return this.write(this.prisma, id, userId, {
      access,
      hidden,
      templateId,
      ...(settings !== undefined && { settings: settingsToJson(settings) }),
    });
  }

  /** Shows readers the profile as it is now, at the same address. */
  async publish(id: string, userId: string): Promise<ResumeLinkDto> {
    return this.prisma.$transaction(async (tx) => {
      // Before the profile is read, or a slow request would put an older
      // version over the one published meanwhile
      await tx.$queryRaw`SELECT id FROM "ResumeLink" WHERE id = ${id} FOR UPDATE`;
      const link = await tx.resumeLink.findFirst({
        where: { id, createdById: userId },
        select: { profileData: { select: { content: true } } },
      });
      if (!link) throw notFound(id);
      return this.write(tx, id, userId, {
        content: link.profileData.content ?? {},
        publishedAt: new Date(),
      });
    });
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

  private async write(
    db: Prisma.TransactionClient,
    id: string,
    userId: string,
    data: Prisma.ResumeLinkUpdateManyMutationInput,
  ): Promise<ResumeLinkDto> {
    const [link] = await db.resumeLink.updateManyAndReturn({
      where: { id, createdById: userId },
      data,
      select: SHOWN,
    });
    if (!link) throw notFound(id);
    return this.present(link, db);
  }

  private async present(
    link: ShownLink,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<ResumeLinkDto> {
    return toDto(link, (await this.outdatedOf([link], db)).has(link.id));
  }

  /**
   * Links whose profile has other content now. Compared in the database, so no
   * document leaves it; `updatedAt` would also change with the private title.
   */
  private async outdatedOf(
    links: { id: string }[],
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Set<string>> {
    if (links.length === 0) return new Set();
    const rows = await db.$queryRaw<{ id: string }[]>`
      SELECT link.id FROM "ResumeLink" AS link
      JOIN "ProfileData" AS profile ON profile.id = link."profileDataId"
      WHERE link.id IN (${Prisma.join(links.map(({ id }) => id))})
        AND link.content <> profile.content`;
    return new Set(rows.map(({ id }) => id));
  }
}

const notFound = (id: string) =>
  new NotFoundException(`Resume link with ID ${id} not found`);

function toDto(
  { profileData, settings, hidden, ...link }: ShownLink,
  outdated: boolean,
): ResumeLinkDto {
  return {
    ...link,
    hidden: hidden as HideablePart[],
    settings: settings as ResumeSettingsDto,
    profileDataTitle: profileData.title,
    outdated,
  };
}
