import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { LinkAccess, Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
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
  async request({ code, version }: OpenLink) {
    const link = await this.readAtOnce(
      this.prisma.resumeLink.findUnique({
        where: {
          code,
          updatedAt: version.link,
          profileData: { updatedAt: version.profile },
        },
        select: {
          hidden: true,
          templateId: true,
          settings: true,
          profileData: { select: { content: true } },
        },
      }),
    );
    if (!link) throw new LinkChanged();
    return {
      templateId: link.templateId,
      settings: link.settings,
      data: withoutHidden(link.profileData.content, link.hidden),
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
