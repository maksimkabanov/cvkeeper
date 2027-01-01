import {
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

/**
 * Pages made at once for all readers. The renderer also makes the previews and
 * PDFs of signed-in users, and strangers must not take it away from them.
 */
export const PAGES_AT_ONCE = 4;

/**
 * How long a place is kept for a reader who is not there: enough to reload the
 * page. Whoever closed it is out of the line after that.
 */
export const AWAY_MS = 15_000;

/** How long a request waits before it tells a new reader that it takes longer. */
export const FIRST_WAIT_MS = 3_000;

/** The same for a reader who has been told. */
export const NEXT_WAIT_MS = 15_000;

/**
 * The longest a page may hold its turn, or four that hang would stop all others. Longer than
 * the renderer may take (`PAGE_TIMEOUT_MS` of its client).
 */
export const TURN_MS = 20_000;

/** What a page is taken to need before the first one is made. */
const USUAL_PAGE_MS = 500;

type Ticket = {
  id: string;
  /** The version of the page the reader waits for. */
  page: string;
};

/** The page, or: look again, it may be there now; or: the wait is over. */
type Turn<T> = { made: T } | 'look' | 'over';

type Waiter = {
  end: (turn: 'mine' | 'look' | 'over') => void;
  fail: (error: Error) => void;
};

type Place = {
  page: string;
  /** The requests of the reader that wait now: none while the reader is away. */
  waiters: Set<Waiter>;
  /** Takes the place away from a reader who stays away. */
  expiry?: NodeJS.Timeout;
};

/**
 * Lets readers have their pages made in the order they came. The line is in the
 * memory of this process: a restart loses the order, but nobody is turned away,
 * as readers ask again. During a deploy each of the two containers has its own.
 */
@Injectable()
export class PageQueue implements OnModuleDestroy {
  /** By the id of the ticket, in the order the readers came. */
  private readonly line = new Map<string, Place>();
  /** The pages that are being made. */
  private readonly making = new Set<string>();
  private pageMs = USUAL_PAGE_MS;
  private stopping = false;

  /**
   * Waits for the turn of the ticket and makes its page. The wait is over after
   * a while, or when `signal` tells that the reader has left; the place is kept
   * for `AWAY_MS` then.
   */
  async inTurn<T>(
    { id, page }: Ticket,
    make: () => Promise<T>,
    signal: AbortSignal,
  ): Promise<Turn<T>> {
    const known = this.line.get(id);
    const place = known ?? { page, waiters: new Set() };
    place.page = page;
    this.line.set(id, place);
    const turn = await this.turn(
      id,
      place,
      known ? NEXT_WAIT_MS : FIRST_WAIT_MS,
      signal,
    );
    return turn === 'mine' ? { made: await this.make(id, page, make) } : turn;
  }

  /** The reader has the page and needs the place no more, unless a second tab waits with it. */
  forget(id: string): void {
    const place = this.line.get(id);
    if (!place || place.waiters.size > 0) return;
    clearTimeout(place.expiry);
    this.line.delete(id);
  }

  /** About how long the reader still has to wait. */
  secondsLeft(id: string): number {
    const pages = new Set(this.making);
    const mine = this.line.get(id);
    if (mine && !this.making.has(mine.page)) {
      for (const [other, { page }] of this.line) {
        pages.add(page);
        if (other === id) break;
      }
    }
    return Math.ceil((pages.size * this.pageMs) / PAGES_AT_ONCE / 1000);
  }

  /** On a deploy: readers ask again and go on in the next container. */
  onModuleDestroy(): void {
    this.stopping = true;
    for (const { waiters } of this.line.values()) {
      for (const { end } of [...waiters]) end('over');
    }
  }

  private turn(
    id: string,
    place: Place,
    waitMs: number,
    signal: AbortSignal,
  ): Promise<'mine' | 'look' | 'over'> {
    clearTimeout(place.expiry);
    return new Promise((resolve, reject) => {
      const stopWaiting = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', over);
        place.waiters.delete(waiter);
        if (place.waiters.size > 0) return;
        clearTimeout(place.expiry);
        place.expiry = setTimeout(() => {
          if (this.line.get(id) === place) this.line.delete(id);
        }, AWAY_MS).unref();
      };
      const waiter: Waiter = {
        end: (turn) => {
          stopWaiting();
          resolve(turn);
        },
        fail: (error) => {
          stopWaiting();
          reject(error);
        },
      };
      const over = () => waiter.end('over');
      const timer = setTimeout(over, waitMs);
      signal.addEventListener('abort', over);
      place.waiters.add(waiter);
      if (this.stopping || signal.aborted) over();
      else this.shareTurns();
    });
  }

  /**
   * First come first served. A page that is being made is not made twice, and its
   * reader keeps the place until then, as they may reload the page meanwhile.
   */
  private shareTurns(): void {
    for (const { page, waiters } of this.line.values()) {
      if (this.making.size >= PAGES_AT_ONCE) return;
      const [first] = waiters;
      if (!first || this.making.has(page)) continue;
      this.making.add(page);
      first.end('mine');
    }
  }

  private async make<T>(
    id: string,
    page: string,
    make: () => Promise<T>,
  ): Promise<T> {
    const started = Date.now();
    let failure: unknown;
    let limit: NodeJS.Timeout | undefined;
    const tooLong = new Promise<never>((_resolve, reject) => {
      limit = setTimeout(() => {
        const error = new ServiceUnavailableException(
          'The page cannot be shown now',
        );
        // Nobody else sees it: the work goes on without an end
        reportError(error, { operation: 'page-queue' });
        reject(error);
      }, TURN_MS);
    });
    try {
      return await Promise.race([make(), tooLong]);
    } catch (error) {
      failure = error;
      throw error;
    } finally {
      clearTimeout(limit);
      this.pageMs += (Date.now() - started - this.pageMs) / 5;
      this.making.delete(page);
      this.tellOthers(page, failure);
      this.forget(id);
      this.shareTurns();
    }
  }

  /** Those who wait for the same page. */
  private tellOthers(page: string, failure: unknown): void {
    for (const place of this.line.values()) {
      if (place.page !== page) continue;
      for (const { end, fail } of [...place.waiters]) {
        // Not a refusal: that is about the reader, not about the page
        if (failure instanceof ServiceUnavailableException) fail(failure);
        else end('look');
      }
    }
  }
}
