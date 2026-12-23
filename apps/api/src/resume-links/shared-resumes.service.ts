import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { LinkAccess, Prisma } from '../generated/client';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import { PrismaService } from '../prisma.service';
import { withoutHidden } from './hidden-parts';
import { SharedPages } from './shared-pages';

/** What `newCode` of the links makes: 16 bytes as base64url. */
const CODE = /^[\w-]{22}$/;

/** When the link and its profile were last changed. */
type Version = { link: Date; profile: Date };

/** The link or its profile was changed after its access was checked. */
class LinkChanged extends Error {}

/** Resumes as the readers of their links get them. */
@Injectable()
export class SharedResumesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly renderer: RendererClient,
    private readonly pages: SharedPages,
  ) {}

  /**
   * The page behind a link. Whether the link is open and which version it has
   * is read on every request, so a closed or changed link takes effect at once;
   * only the page of a version is kept (`SharedPages`).
   */
  async page(code: string, readerId: string | undefined): Promise<string> {
    const link = CODE.test(code)
      ? await this.readAtOnce(
          this.prisma.resumeLink.findUnique({
            where: { code },
            select: {
              access: true,
              updatedAt: true,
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
    const key = `${code} ${version.link.getTime()} ${version.profile.getTime()}`;
    try {
      return await this.pages.get(key, () => this.make(code, version));
    } catch (error) {
      if (error instanceof LinkChanged) return this.page(code, readerId);
      throw error;
    }
  }

  /** The page of the version whose access was checked, never of a later one. */
  private async make(code: string, version: Version): Promise<string> {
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
    try {
      return await this.renderer.sharedPage({
        templateId: link.templateId,
        settings: link.settings,
        data: withoutHidden(link.profileData.content, link.hidden),
      });
    } catch (error) {
      if (!(error instanceof RendererRefusal)) throw error;
      // Reported by the client already; a reader can only try again
      throw new ServiceUnavailableException('The page cannot be shown now', {
        cause: error,
      });
    }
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
