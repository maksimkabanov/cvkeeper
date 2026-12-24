import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { LinkAccess, Prisma } from '../generated/client';
import {
  anonymousResume,
  COMPANY_OF_RESUME,
} from '../anonymous-resumes/company-resumes';
import { PrismaService } from '../prisma.service';
import type { ResumeSettingsDto } from '../resume-settings/resume-settings.dto';
import type { RenderRequest } from '../prints/renderer-client';
import { withoutHidden } from './hidden-parts';

/** What `newCode` of the links makes: 16 bytes as base64url. */
const CODE = /^[\w-]{22}$/;

/** When the link and its profile were last changed. */
type Version = { link: Date; profile: Date };

/** An open link and the key of the page it has now. */
export type OpenLink = {
  id: string;
  code: string;
  ownerId: string;
  version: Version;
  /** Names the link and the versions of it and its profile (`SharedPrintQueue.cleanUp`). */
  page: string;
};

/** The link or its profile was changed after its access was checked. */
export class LinkChanged extends Error {}

const pageOf = (linkId: string, { link, profile }: Version) =>
  `${linkId} ${link.getTime()} ${profile.getTime()}`;

/** The links as their readers may use them: every way to show one asks here. */
@Injectable()
export class OpenLinks {
  constructor(private readonly prisma: PrismaService) {}

  /** The link, when this reader may see it now. */
  async open(code: string, readerId: string | undefined): Promise<OpenLink> {
    const link = CODE.test(code)
      ? await this.readAtOnce(
          this.prisma.resumeLink.findUnique({
            where: { code },
            select: {
              id: true,
              access: true,
              updatedAt: true,
              createdById: true,
              createdBy: { select: { sharingBlockedAt: true } },
              profileData: { select: { updatedAt: true } },
            },
          }),
        )
      : null;
    // A blocked link looks like a closed one: its reader need not know more
    if (!link || link.createdBy.sharingBlockedAt) {
      throw new NotFoundException('There is no such resume');
    }
    if (link.access !== LinkAccess.ANYONE && readerId === undefined) {
      throw new UnauthorizedException('Sign in to see this resume');
    }
    const version = {
      link: link.updatedAt,
      profile: link.profileData.updatedAt,
    };
    return {
      id: link.id,
      code,
      ownerId: link.createdById,
      version,
      page: pageOf(link.id, version),
    };
  }

  /**
   * Refuses (`LinkChanged`) when the link is closed or has another version by
   * now, and keeps it from being closed until the transaction ends.
   */
  async lockVersion(
    tx: Prisma.TransactionClient,
    { id, page }: OpenLink,
  ): Promise<void> {
    await tx.$queryRaw`SELECT 1 FROM "ResumeLink" WHERE "id" = ${id} FOR KEY SHARE`;
    const link = await tx.resumeLink.findUnique({
      where: { id },
      select: {
        updatedAt: true,
        profileData: { select: { updatedAt: true } },
      },
    });
    const now =
      link &&
      pageOf(id, { link: link.updatedAt, profile: link.profileData.updatedAt });
    if (now !== page) throw new LinkChanged();
  }

  /**
   * What the renderer needs for the version whose access was checked, never for
   * a later one (`LinkChanged`), without what the owner hides.
   */
  async request({ code, version }: OpenLink): Promise<RenderRequest> {
    const link = await this.readAtOnce(
      this.prisma.resumeLink.findUnique({
        where: {
          code,
          updatedAt: version.link,
          profileData: { updatedAt: version.profile },
        },
        select: {
          hidden: true,
          anonymous: true,
          alias: true,
          templateId: true,
          settings: true,
          profileData: {
            select: {
              content: true,
              organization: { select: COMPANY_OF_RESUME },
            },
          },
        },
      }),
    );
    if (!link) throw new LinkChanged();
    const { templateId, settings, profileData } = link;
    if (!link.anonymous) {
      const data = withoutHidden(profileData.content, link.hidden);
      return { templateId, settings, data };
    }
    // Hides more by itself, and looks for the hidden contacts in the texts
    const { language } = settings as ResumeSettingsDto;
    const resume = anonymousResume(
      profileData.content,
      profileData.organization,
      {
        alias: link.alias,
        language,
      },
    );
    return {
      templateId,
      settings,
      data: resume.data,
      ...(resume.brand && { brand: resume.brand }),
    };
  }

  /**
   * Prisma reads a link and its profile with two statements: in one snapshot,
   * so that a save or a deletion between them cannot mix two versions.
   */
  private async readAtOnce<T>(query: Prisma.PrismaPromise<T>): Promise<T> {
    const [result] = await this.prisma.$transaction([query], {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    });
    return result;
  }
}
