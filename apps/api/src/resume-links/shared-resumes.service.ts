import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { LinkAccess } from '../generated/client';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import { PrismaService } from '../prisma.service';
import { withoutHidden } from './hidden-parts';
import { SharedPages } from './shared-pages';

/** What `newCode` of the links makes: 16 bytes as base64url. */
const CODE = /^[\w-]{22}$/;

/** The link was changed or closed after its access was checked. */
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
      ? await this.prisma.resumeLink.findUnique({
          where: { code },
          select: {
            access: true,
            updatedAt: true,
            createdBy: { select: { sharingBlockedAt: true } },
          },
        })
      : null;
    // A blocked link looks like a closed one: its reader need not know more
    if (!link || link.createdBy.sharingBlockedAt) {
      throw new NotFoundException('There is no such resume');
    }
    if (link.access !== LinkAccess.ANYONE && readerId === undefined) {
      throw new UnauthorizedException('Sign in to see this resume');
    }
    const version = link.updatedAt;
    try {
      return await this.pages.get(`${code} ${version.getTime()}`, () =>
        this.make(code, version),
      );
    } catch (error) {
      if (error instanceof LinkChanged) return this.page(code, readerId);
      throw error;
    }
  }

  /** The page of the version whose access was checked, never of a later one. */
  private async make(code: string, version: Date): Promise<string> {
    const link = await this.prisma.resumeLink.findUnique({
      where: { code, updatedAt: version },
      select: { content: true, hidden: true, templateId: true, settings: true },
    });
    if (!link) throw new LinkChanged();
    try {
      return await this.renderer.sharedPage({
        templateId: link.templateId,
        settings: link.settings,
        data: withoutHidden(link.content, link.hidden),
      });
    } catch (error) {
      if (!(error instanceof RendererRefusal)) throw error;
      // Reported by the client already; a reader can only try again
      throw new ServiceUnavailableException('The page cannot be shown now', {
        cause: error,
      });
    }
  }
}
