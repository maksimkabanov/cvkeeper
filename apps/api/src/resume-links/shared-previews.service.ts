import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { RendererClient, RendererRefusal } from '../prints/renderer-client';
import type { SharedResumePreviewDto } from './dto/resume-link.dto';
import { linkPreview } from './link-preview';
import { type OpenLink, OpenLinks } from './open-links';
import { LinkChanged } from './open-resume';
import { SharedCards, SharedPages } from './shared-pages';

/**
 * What messengers and social networks show under a link. They have no account
 * and pass it on to everyone in a chat, so a resume for signed-in users has no
 * preview, whoever asks.
 */
@Injectable()
export class SharedPreviewsService {
  /** Cards being drawn: those who ask together get the same one. */
  private readonly drawing = new Map<string, Promise<void>>();

  constructor(
    private readonly links: OpenLinks,
    private readonly renderer: RendererClient,
    private readonly texts: SharedPages,
    private readonly cards: SharedCards,
  ) {}

  preview(key: string): Promise<SharedResumePreviewDto> {
    return this.latest(
      key,
      (link) => {
        const kept = this.texts.find(textsOf(link));
        // Kept without the address, which must not tell the code to who has the name
        return (
          kept && {
            ...(JSON.parse(kept) as ReturnType<typeof linkPreview>),
            card: cardAddress(link),
          }
        );
      },
      async (link) => {
        const { data } = await link.request();
        this.texts.keep(textsOf(link), JSON.stringify(linkPreview(data)));
      },
    );
  }

  card(code: string): Promise<Buffer> {
    return this.latest(
      code,
      (link) => this.cards.find(link.page),
      (link) => {
        const { page } = link;
        const drawing =
          this.drawing.get(page) ??
          this.draw(link).finally(() => this.drawing.delete(page));
        this.drawing.set(page, drawing);
        return drawing;
      },
    );
  }

  /**
   * What is kept of the link as it is now. The link is read again after it is
   * made: one closed or changed meanwhile must not be shown as it was.
   */
  private async latest<T>(
    code: string,
    find: (link: OpenLink) => T | undefined | '',
    make: (link: OpenLink) => Promise<void>,
  ): Promise<T> {
    for (;;) {
      const link = await this.links.open(code, undefined);
      const kept = find(link);
      if (kept) return kept;
      try {
        await make(link);
      } catch (error) {
        if (!(error instanceof LinkChanged)) throw error;
      }
    }
  }

  private async draw(link: OpenLink): Promise<void> {
    const request = await link.request();
    try {
      this.cards.keep(link.page, await this.renderer.card(request));
    } catch (error) {
      if (!(error instanceof RendererRefusal)) throw error;
      // Reported by the client already
      throw new ServiceUnavailableException('The picture cannot be made now', {
        cause: error,
      });
    }
  }
}

const textsOf = ({ page }: OpenLink) => `preview ${page}`;

/** Messengers keep a picture by its address, so a change must give a new one. */
const cardAddress = ({ key, version }: OpenLink) =>
  `/api/shared-resumes/${key}/card.jpg?v=${Math.max(version.link.getTime(), version.profile.getTime())}`;
