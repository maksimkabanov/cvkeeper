import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import type { RenderRequestDto } from '../render/dto/render-request.dto';
import { RenderService } from '../render/render.service';
import { CARD_SIZE, cardDocument } from './card-document';
import { Limiter } from './limiter';
import { PrintBrowser } from './print-browser';
import { PRINT_ORIGIN } from './print-requests';
import { answer } from './print.service';

/**
 * Cards that may wait for a turn: about as many as are drawn before `api` gives
 * up. A messenger does not come back, so a place in a queue would not help it.
 */
const WAITING_CARDS = 64;
/** Longest a card may take; a messenger waits for it. */
const CARD_TIMEOUT_MS = 8_000;

/** Draws the picture messengers show under the link of a shared resume. */
@Injectable()
export class CardService {
  /** One at a time and apart from the prints: strangers must not hold those up. */
  private readonly limiter = new Limiter({ active: 1, waiting: WAITING_CARDS });

  constructor(
    private readonly renderer: RenderService,
    private readonly browser: PrintBrowser,
  ) {}

  async draw(request: RenderRequestDto): Promise<Buffer> {
    // Unknown templates fail here, before taking a turn. Levels are too long for a card
    const html = cardDocument(
      this.renderer.view(request, {
        showSkillLevel: false,
        skillLevelStyle: undefined,
      }),
    );
    return this.limiter.run(() => this.picture(html));
  }

  /** Draws a page; `timeoutMs` is for tests. */
  async picture(html: string, timeoutMs = CARD_TIMEOUT_MS): Promise<Buffer> {
    try {
      const picture = await this.browser.use(
        { viewport: CARD_SIZE, javaScriptEnabled: false },
        timeoutMs,
        async (context) => {
          const page = await context.newPage();
          await page.route('**/*', (route) => answer(route, html));
          await page.goto(`${PRINT_ORIGIN}/`, { timeout: timeoutMs });
          return page.screenshot({
            type: 'jpeg',
            quality: 88,
            timeout: timeoutMs,
          });
        },
      );
      if (picture) return picture;
      throw new Error('Drawing the card took too long');
    } catch (error) {
      // A 503 is not reported by itself, but a card should not fail
      reportError(error, { operation: 'draw-card' });
      throw new ServiceUnavailableException('The card could not be drawn', {
        cause: error,
      });
    }
  }
}
