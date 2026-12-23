import { randomUUID } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import { LinkChanged, type OpenLink, OpenLinks } from './open-links';
import { AWAY_MS, PageQueue } from './page-queue';
import { SharedPages } from './shared-pages';

/** A page, or about how long the reader still has to wait for it. */
export type SharedPage = { html: string } | { waitSeconds: number };

/**
 * How long a request without a ticket waits, as it cannot go on with its
 * place. With the time to make the page (`PAGE_TIMEOUT_MS`) it stays below the
 * 60 s the gateway waits.
 */
export const NO_TICKET_WAIT_MS = 40_000;

/** Resumes as the readers of their links get them. */
@Injectable()
export class SharedResumesService {
  constructor(
    private readonly links: OpenLinks,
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
      const link = await this.links.open(code, readerId);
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

  /**
   * Makes the page as it is now that its turn has come: an owner who saved
   * meanwhile does not send the reader back to the end of the line.
   */
  private async makeLatest(
    code: string,
    readerId: string | undefined,
  ): Promise<string> {
    for (;;) {
      const link = await this.links.open(code, readerId);
      const { page } = link;
      // A reader who came after the save may have had it made already
      const kept = this.pages.find(page);
      if (kept !== undefined) return kept;
      try {
        const html = await this.make(link);
        this.pages.keep(page, html);
        return html;
      } catch (error) {
        if (!(error instanceof LinkChanged)) throw error;
      }
    }
  }

  private async make(link: OpenLink): Promise<string> {
    const request = await this.links.request(link);
    try {
      return await this.renderer.sharedPage(request);
    } catch (error) {
      if (!(error instanceof RendererRefusal)) throw error;
      // Reported by the client already; a reader can only try again
      throw new ServiceUnavailableException('The page cannot be shown now', {
        cause: error,
      });
    }
  }
}
