import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import { LinkChanged, type OpenResume } from './open-resume';
import { PageQueue } from './page-queue';
import { SharedPages } from './shared-pages';

/** A page, or about how long the reader still has to wait for it. */
type SharedPage = { html: string } | { waitSeconds: number };

/** Resumes as their readers get them, behind a link or in an offer. */
@Injectable()
export class SharedResumesService {
  constructor(
    private readonly renderer: RendererClient,
    private readonly pages: SharedPages,
    private readonly queue: PageQueue,
  ) {}

  /**
   * The page of a resume. Whether it is open and which version it has (`look`)
   * is read on every request and again after a wait, so a closed or changed link
   * takes effect at once; only the page of a version is kept (`SharedPages`).
   *
   * A page that is not made yet waits for its turn. The reader is told how long
   * it takes, and keeps the place by asking again with the same `ticket`.
   */
  async page(
    look: () => Promise<OpenResume>,
    { ticket, signal }: { ticket: string; signal: AbortSignal },
  ): Promise<SharedPage> {
    for (let waited = false; ; waited = true) {
      const link = await look();
      const id = `${link.id} ${ticket}`;
      const html = this.pages.find(link.page);
      if (html !== undefined) {
        if (waited) this.queue.forget(id);
        return { html };
      }
      const turn = await this.queue.inTurn(
        { id, page: link.page },
        () => this.makeLatest(look),
        signal,
      );
      if (turn === 'look') continue;
      if (turn !== 'over') return { html: turn.made };
      // Closed meanwhile: the reader is not to wait for it any more
      await look();
      return { waitSeconds: this.queue.secondsLeft(id) };
    }
  }

  /**
   * Makes the page as it is now that its turn has come: an owner who saved
   * meanwhile does not send the reader back to the end of the line.
   */
  private async makeLatest(look: () => Promise<OpenResume>): Promise<string> {
    for (;;) {
      const link = await look();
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

  private async make(link: OpenResume): Promise<string> {
    const request = await link.request();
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
