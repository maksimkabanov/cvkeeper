import { TooManyPrintsException } from './too-many-prints';

/**
 * At most `limit` prints of a user within any `windowMs`. Kept in memory: the
 * renderer has one instance, and a restart only forgives what was printed.
 */
export class PrintQuota {
  /** Times of each user's prints within the window, oldest first. */
  private readonly prints = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /**
   * Counts a print from its start, so prints in progress count too. The
   * returned function takes it back, for a print that gave no PDF.
   */
  take(userId: string): () => void {
    const now = Date.now();
    this.forgetOld(now);

    const times = this.prints.get(userId) ?? [];
    if (times.length >= this.limit) {
      throw new TooManyPrintsException(
        'You have printed too many documents, try again later',
        Math.ceil((times[0] + this.windowMs - now) / 1000),
      );
    }
    times.push(now);
    this.prints.set(userId, times);

    return () => {
      const index = times.indexOf(now);
      if (index >= 0) times.splice(index, 1);
    };
  }

  /** Runs on every print, so users who left do not stay in memory. */
  private forgetOld(now: number) {
    for (const [userId, times] of this.prints) {
      while (times.length > 0 && times[0] <= now - this.windowMs) times.shift();
      if (times.length === 0) this.prints.delete(userId);
    }
  }
}
