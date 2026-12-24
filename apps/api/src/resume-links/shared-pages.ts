import { Injectable } from '@nestjs/common';

/** Characters of all kept pages together; at most two bytes each, so 50 MB. */
export const KEPT_CHARACTERS = 25 * 1024 * 1024;
/** Bytes of all kept cards together, some hundred of them. */
const KEPT_CARD_BYTES = 10 * 1024 * 1024;
/**
 * How long a page or a card may outlive its link in memory, where no reader gets it any
 * more. The privacy policy names this time.
 */
export const PAGE_KEPT_MS = 5 * 60 * 1000;

type Kept<T> = { made: T; expiry: NodeJS.Timeout };

/**
 * What was made of shared resumes, in the memory of this process, so a link
 * opened many times costs the renderer one page. The key must name the versions of the link
 * and its profile, and the caller checks on every request that the reader may
 * still see it.
 */
abstract class KeptByVersion<T extends { length: number }> {
  /** The one opened longest ago comes first. */
  private readonly kept = new Map<string, Kept<T>>();
  private length = 0;

  protected constructor(private readonly room: number) {}

  find(key: string): T | undefined {
    const page = this.kept.get(key);
    if (!page) return undefined;
    this.kept.delete(key);
    this.kept.set(key, page);
    return page.made;
  }

  keep(key: string, made: T): void {
    this.drop(key);
    if (made.length > this.room) return;
    // A timer, not a check on reading: nobody may ever ask for the page again
    const expiry = setTimeout(() => this.drop(key), PAGE_KEPT_MS).unref();
    this.kept.set(key, { made, expiry });
    this.length += made.length;
    for (const oldest of this.kept.keys()) {
      if (this.length <= this.room) break;
      this.drop(oldest);
    }
  }

  private drop(key: string): void {
    const page = this.kept.get(key);
    if (!page) return;
    clearTimeout(page.expiry);
    this.kept.delete(key);
    this.length -= page.made.length;
  }
}

/** The pages, and the texts of link previews as JSON. */
@Injectable()
export class SharedPages extends KeptByVersion<string> {
  constructor() {
    super(KEPT_CHARACTERS);
  }
}

/** The pictures of link previews. */
@Injectable()
export class SharedCards extends KeptByVersion<Buffer> {
  constructor() {
    super(KEPT_CARD_BYTES);
  }
}
