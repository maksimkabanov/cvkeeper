import { randomUUID } from 'node:crypto';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { PageTickets, type Ticket } from './page-tickets';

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

/** Finds the turns that another container, or one that died, has freed. */
const POLL_MS = 1_000;

/** What a page is taken to need before the first one is made. */
const USUAL_PAGE_MS = 500;

/** The page, or: look again, it may be there now; or: the wait is over. */
export type Turn<T> = { made: T } | 'look' | 'over';

type Waiter = {
  ticket: Ticket;
  end: (turn: 'mine' | 'look' | 'over') => void;
  fail: (error: Error) => void;
};

/**
 * Lets readers have their pages made in the order they came. The line is in the
 * database (`PageTickets`); a page is made by the process that holds the
 * request of its reader, so only readers who are there get a turn.
 */
@Injectable()
export class PageQueue implements OnModuleDestroy {
  private readonly logger = new Logger(PageQueue.name);
  private readonly waiters = new Set<Waiter>();
  private pageMs = USUAL_PAGE_MS;
  private poll?: NodeJS.Timeout;
  private sharing = false;
  private shareAgain = false;
  private stopping = false;

  constructor(private readonly tickets: PageTickets) {}

  /**
   * Waits for the turn of the ticket and makes its page. The wait is over after
   * `waitMs` (by default it depends on whether the reader is new), or when
   * `signal` tells that the reader has left; the place is kept for `awayMs` then.
   */
  async inTurn<T>(
    ticket: Ticket,
    make: () => Promise<T>,
    options: { waitMs?: number; awayMs: number; signal: AbortSignal },
  ): Promise<Turn<T>> {
    const { waitMs, awayMs, signal } = options;
    const request = randomUUID();
    const known = await this.tickets.enter(
      ticket,
      request,
      (waitMs ?? NEXT_WAIT_MS) + AWAY_MS,
    );
    if (!known) return 'look';
    let turn: Awaited<ReturnType<PageQueue['turn']>> = 'over';
    try {
      turn = await this.turn(
        ticket,
        waitMs ?? (known === 'new' ? FIRST_WAIT_MS : NEXT_WAIT_MS),
        signal,
      );
    } finally {
      // Also after a failure, or the others would wait for a place nobody has
      if (turn === 'over') await this.tickets.leave(ticket.id, request, awayMs);
    }
    if (turn === 'mine') return { made: await this.make(ticket, make) };
    return turn;
  }

  /** The reader has the page and needs the place no more. */
  forget(id: string): Promise<void> {
    return this.tickets.remove(id);
  }

  /** About how long the reader still has to wait. */
  async secondsLeft(id: string): Promise<number> {
    const pages = (await this.tickets.pagesAhead(id)) + 1;
    return Math.ceil((pages * this.pageMs) / PAGES_AT_ONCE / 1000);
  }

  /** On a deploy: readers ask again and go on in the next container. */
  onModuleDestroy(): void {
    this.stopping = true;
    clearInterval(this.poll);
    for (const { end } of [...this.waiters]) end('over');
  }

  private turn(
    ticket: Ticket,
    waitMs: number,
    signal: AbortSignal,
  ): Promise<'mine' | 'look' | 'over'> {
    if (this.stopping || signal.aborted) return Promise.resolve('over');
    return new Promise((resolve, reject) => {
      const stopWaiting = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', over);
        this.waiters.delete(waiter);
        if (this.waiters.size === 0) {
          clearInterval(this.poll);
          this.poll = undefined;
        }
      };
      const waiter: Waiter = {
        ticket,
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
      this.waiters.add(waiter);
      this.poll ??= setInterval(() => void this.lookAround(), POLL_MS);
      void this.shareTurns();
    });
  }

  private async make<T>(ticket: Ticket, make: () => Promise<T>): Promise<T> {
    const started = Date.now();
    let failure: unknown;
    try {
      return await make();
    } catch (error) {
      failure = error;
      throw error;
    } finally {
      this.pageMs += (Date.now() - started - this.pageMs) / 5;
      try {
        await this.tickets.remove(ticket.id);
      } catch (error) {
        // The page is made all the same; the lease frees the turn
        this.report(error);
      }
      this.tellOthers(ticket, failure);
      void this.shareTurns();
    }
  }

  /** Those who wait for the same page, or with the same ticket in a second tab. */
  private tellOthers({ id, page }: Ticket, failure: unknown): void {
    for (const { ticket, end, fail } of [...this.waiters]) {
      if (ticket.id !== id && ticket.page !== page) continue;
      // Not a refusal: that is about the reader, not about the page
      if (failure instanceof ServiceUnavailableException) fail(failure);
      else end('look');
    }
  }

  /** What nobody tells this process: closed links and turns freed elsewhere. */
  private async lookAround(): Promise<void> {
    try {
      const missing = new Set(await this.tickets.missing(this.waitingIds()));
      for (const { ticket, end } of [...this.waiters]) {
        if (missing.has(ticket.id)) end('look');
      }
    } catch (error) {
      this.report(error);
    }
    await this.shareTurns();
  }

  private waitingIds(): string[] {
    return [...this.waiters].map(({ ticket }) => ticket.id);
  }

  private report(error: unknown): void {
    this.logger.error('The queue of shared pages failed', error);
    reportError(error, { operation: 'page-queue' });
  }

  /** Gives the free turns to the readers of this process, first come first served. */
  private async shareTurns(): Promise<void> {
    if (this.sharing) {
      this.shareAgain = true;
      return;
    }
    this.sharing = true;
    try {
      do {
        this.shareAgain = false;
        while (await this.shareTurn());
      } while (this.shareAgain);
    } catch (error) {
      this.report(error);
    } finally {
      this.sharing = false;
    }
  }

  private async shareTurn(): Promise<boolean> {
    const ids = this.waitingIds();
    if (ids.length === 0) return false;
    const id = await this.tickets.claim(ids, PAGES_AT_ONCE);
    if (id === undefined) return false;
    const waiter = [...this.waiters].find(({ ticket }) => ticket.id === id);
    if (waiter) waiter.end('mine');
    // The reader left meanwhile
    else await this.tickets.giveBack(id);
    return true;
  }
}
