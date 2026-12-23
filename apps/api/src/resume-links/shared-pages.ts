import { Injectable, ServiceUnavailableException } from '@nestjs/common';

/** Characters of all kept pages together; at most two bytes each, so 50 MB. */
export const KEPT_CHARACTERS = 25 * 1024 * 1024;
/**
 * How long a page may outlive its link in memory, where no reader gets it any
 * more. The privacy policy names this time.
 */
export const PAGE_KEPT_MS = 5 * 60 * 1000;
/**
 * Pages made at once for all readers. The renderer also makes the previews and
 * PDFs of signed-in users, and strangers must not take it away from them.
 */
export const PAGES_AT_ONCE = 4;
/**
 * Pages that may wait for their turn; one more is refused at once. Few enough
 * that the last one is served within the 60 s the gateway waits, even when each
 * page takes the renderer its longest (`PAGE_TIMEOUT_MS`).
 */
export const PAGES_WAITING = 16;

type KeptPage = { html: string; expiry: NodeJS.Timeout };

/**
 * Pages of shared resumes in the memory of this process, so a link opened many
 * times costs the renderer one page. The key must name the versions of the link
 * and its profile, and the caller checks on every request that the reader may
 * still see it.
 */
@Injectable()
export class SharedPages {
  /** The page opened longest ago comes first. */
  private readonly kept = new Map<string, KeptPage>();
  private readonly beingMade = new Map<string, Promise<string>>();
  private readonly waiting: (() => void)[] = [];
  private running = 0;
  private characters = 0;

  /** The page of `key`; readers who come while it is made wait for the same one. */
  async get(key: string, make: () => Promise<string>): Promise<string> {
    const page = this.kept.get(key);
    if (page) {
      this.kept.delete(key);
      this.kept.set(key, page);
      return page.html;
    }
    const started = this.beingMade.get(key);
    if (started) return started;
    const making = this.inTurn(make)
      .then((html) => {
        this.keep(key, html);
        return html;
      })
      .finally(() => this.beingMade.delete(key));
    this.beingMade.set(key, making);
    return making;
  }

  private async inTurn(make: () => Promise<string>): Promise<string> {
    if (this.running < PAGES_AT_ONCE) this.running += 1;
    else if (this.waiting.length < PAGES_WAITING) {
      await new Promise<void>((start) => this.waiting.push(start));
    } else {
      throw new ServiceUnavailableException(
        'Too many pages are being made, try again shortly',
      );
    }
    try {
      return await make();
    } finally {
      // The place goes straight to the next page, so nobody slips in between
      const next = this.waiting.shift();
      if (next) next();
      else this.running -= 1;
    }
  }

  private keep(key: string, html: string): void {
    if (html.length > KEPT_CHARACTERS) return;
    // A timer, not a check on reading: nobody may ever ask for the page again
    const expiry = setTimeout(() => this.drop(key), PAGE_KEPT_MS).unref();
    this.kept.set(key, { html, expiry });
    this.characters += html.length;
    for (const oldest of this.kept.keys()) {
      if (this.characters <= KEPT_CHARACTERS) break;
      this.drop(oldest);
    }
  }

  private drop(key: string): void {
    const page = this.kept.get(key);
    if (!page) return;
    clearTimeout(page.expiry);
    this.kept.delete(key);
    this.characters -= page.html.length;
  }
}
