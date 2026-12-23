import { Injectable } from '@nestjs/common';

/** Characters of all kept pages together; at most two bytes each, so 50 MB. */
export const KEPT_CHARACTERS = 25 * 1024 * 1024;
/**
 * How long a page may outlive its link in memory, where no reader gets it any
 * more. The privacy policy names this time.
 */
export const PAGE_KEPT_MS = 5 * 60 * 1000;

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
  private characters = 0;

  find(key: string): string | undefined {
    const page = this.kept.get(key);
    if (!page) return undefined;
    this.kept.delete(key);
    this.kept.set(key, page);
    return page.html;
  }

  keep(key: string, html: string): void {
    this.drop(key);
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
