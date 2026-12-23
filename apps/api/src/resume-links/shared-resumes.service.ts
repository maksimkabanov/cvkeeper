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

/** What `newCode` of the links makes: 16 bytes as base64url. */
const CODE = /^[\w-]{22}$/;

/** Resumes as the readers of their links get them. */
@Injectable()
export class SharedResumesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly renderer: RendererClient,
  ) {}

  /**
   * The page behind a link. Made anew each time and kept nowhere, so a closed
   * or changed link takes effect at once.
   */
  async page(code: string, readerId: string | undefined): Promise<string> {
    const link = CODE.test(code)
      ? await this.prisma.resumeLink.findUnique({
          where: { code },
          select: {
            access: true,
            content: true,
            hidden: true,
            templateId: true,
            settings: true,
          },
        })
      : null;
    if (!link) throw new NotFoundException('There is no such resume');
    if (link.access !== LinkAccess.ANYONE && readerId === undefined) {
      throw new UnauthorizedException('Sign in to see this resume');
    }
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
