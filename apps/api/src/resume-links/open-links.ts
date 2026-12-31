import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { LinkAccess, Prisma } from '../generated/client';
import {
  anonymousResume,
  brandOfNamed,
  COMPANY_OF_RESUME,
} from '../anonymous-resumes/company-resumes';
import { withPhoto } from '../photos/stored-photos';
import { PrismaService } from '../prisma.service';
import type { RenderRequest } from '../prints/renderer-client';
import { levelsForRenderer, SKILL_LEVELS } from '../skills/levels-in-links';
import { withoutHidden } from './hidden-parts';
import { linkAt, LOOK, lookOf } from './link-parts';
import { LinkChanged, type OpenResume } from './open-resume';

/** When the link and its profile were last changed. */
type Version = { link: Date; profile: Date };

/** An open link and the key of the page it has now. */
export type OpenLink = OpenResume & {
  /** What the reader asked with: the code of the link or its name. */
  key: string;
  version: Version;
};

/** Read back in SQL by `SharedPrintQueue.cleanUp`. */
const pageOf = (linkId: string, { link, profile }: Version) =>
  `${linkId} ${link.getTime()} ${profile.getTime()}`;

/** The links as their readers may use them: every way to show one asks here. */
@Injectable()
export class OpenLinks {
  constructor(private readonly prisma: PrismaService) {}

  /** The link, when this reader may see it now. */
  async open(key: string, readerId: string | undefined): Promise<OpenLink> {
    const where = linkAt(key);
    const link = where
      ? await this.readAtOnce(
          this.prisma.resumeLink.findUnique({
            where,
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
    const { id } = link;
    const page = pageOf(id, version);
    return {
      id,
      key,
      ownerId: link.createdById,
      version,
      page,
      of: { linkId: id },
      lock: (tx) => this.lockVersion(tx, { id, page }),
      request: () => this.request({ id, version }),
    };
  }

  private async lockVersion(
    tx: Prisma.TransactionClient,
    { id, page }: Pick<OpenLink, 'id' | 'page'>,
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

  private async request({
    id,
    version,
  }: Pick<OpenLink, 'id' | 'version'>): Promise<RenderRequest> {
    const link = await this.readAtOnce(
      this.prisma.resumeLink.findUnique({
        where: {
          id,
          updatedAt: version.link,
          profileData: { updatedAt: version.profile },
        },
        select: {
          hidden: true,
          anonymous: true,
          alias: true,
          ...LOOK,
          createdBy: { select: { skills: SKILL_LEVELS } },
          profileData: {
            select: {
              content: true,
              look: true,
              organizationId: true,
              organization: { select: COMPANY_OF_RESUME },
            },
          },
        },
      }),
    );
    if (!link) throw new LinkChanged();
    const { profileData } = link;
    const { templateId, settings } = lookOf(link, profileData);
    if (!link.anonymous) {
      const data = await withPhoto(
        this.prisma,
        withoutHidden(profileData.content, link.hidden),
      );
      const brand = brandOfNamed(profileData.organization);
      // The list is of a person: the resumes of a company are of its employees
      const skillLevels =
        settings.skillLevelStyle && profileData.organizationId === null
          ? levelsForRenderer(link.createdBy.skills)
          : [];
      return {
        templateId,
        settings,
        data,
        ...(brand && { brand }),
        ...(skillLevels.length > 0 && { skillLevels }),
      };
    }
    // Hides more by itself, and looks for the hidden contacts in the texts
    const resume = anonymousResume(
      profileData.content,
      profileData.organization,
      {
        alias: link.alias,
        language: settings.language,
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
