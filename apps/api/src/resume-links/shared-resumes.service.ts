import { randomUUID } from 'node:crypto';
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
import { AWAY_MS, PageQueue } from './page-queue';
import { SharedPages } from './shared-pages';

/** What `newCode` of the links makes: 16 bytes as base64url. */
const CODE = /^[\w-]{22}$/;

/** When the link and its profile were last changed. */
type Version = { link: Date; profile: Date };

/** An open link and the key of the page it has now. */
type OpenLink = { id: string; version: Version; page: string };

/** A page, or about how long the reader still has to wait for it. */
export type SharedPage = { html: string } | { waitSeconds: number };

/**
 * How long a request without a ticket waits, as it cannot go on with its
 * place. With the time to make the page (`PAGE_TIMEOUT_MS`) it stays below the
 * 60 s the gateway waits.
 */
export const NO_TICKET_WAIT_MS = 40_000;

/** The link or its profile was changed after its access was checked. */
class LinkChanged extends Error {}

/** Resumes as the readers of their links get them. */
@Injectable()
export class SharedResumesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly renderer: RendererClient,
    private readonly pages: SharedPages,
    private readonly queue: PageQueue,
  ) {}

  /**
   * The page behind a link. Whether the link is open and which version it has
   * is read on every request and again after a wait, so a closed or changed link
   * takes effect at once; only the page of a version is kept (`SharedPages`).
   *
   * A page that is not made yet waits for its turn. A reader who gave a
   * `ticket` is told how long it takes, and keeps the place by asking again.
   */
  async page(
    code: string,
    readerId: string | undefined,
    { ticket, signal }: { ticket?: string; signal: AbortSignal },
  ): Promise<SharedPage> {
    const giveUpAt = Date.now() + NO_TICKET_WAIT_MS;
    const own = ticket ?? randomUUID();
    for (let waited = false; ; waited = true) {
      const link = await this.openLink(code, readerId);
      const id = `${link.id} ${own}`;
      const html = this.pages.find(link.page);
      if (html !== undefined) {
        if (waited) await this.queue.forget(id);
        return { html };
      }
      const turn = await this.queue.inTurn(
        { id, linkId: link.id, page: link.page },
        () => this.makeLatest(code, readerId),
        ticket === undefined
          ? { waitMs: Math.max(0, giveUpAt - Date.now()), awayMs: 0, signal }
          : { awayMs: AWAY_MS, signal },
      );
      if (turn === 'look') continue;
      if (turn !== 'over') return { html: turn.made };
      if (ticket === undefined) {
        throw new ServiceUnavailableException(
          'Too many pages are being made, try again shortly',
        );
      }
      return { waitSeconds: await this.queue.secondsLeft(id) };
    }
  }

  /** The link, when this reader may see it now. */
  private async openLink(
    code: string,
    readerId: string | undefined,
  ): Promise<OpenLink> {
    const link = CODE.test(code)
      ? await this.readAtOnce(
          this.prisma.resumeLink.findUnique({
            where: { code },
            select: {
              id: true,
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
    const page = `${link.id} ${version.link.getTime()} ${version.profile.getTime()}`;
    return { id: link.id, version, page };
  }

  /**
   * Makes the page as it is now that its turn has come: an owner who saved
   * meanwhile does not send the reader back to the end of the line.
   */
  private async makeLatest(
    code: string,
    readerId: string | undefined,
  ): Promise<string> {
    for (;;) {
      const { version, page } = await this.openLink(code, readerId);
      // A reader who came after the save may have had it made already
      const kept = this.pages.find(page);
      if (kept !== undefined) return kept;
      try {
        const html = await this.make(code, version);
        this.pages.keep(page, html);
        return html;
      } catch (error) {
        if (!(error instanceof LinkChanged)) throw error;
      }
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
