/** Window of the limit on requests of one signed-in user. */
export const USER_RATE_LIMIT_WINDOW_MS = 60 * 1000;

/**
 * Requests of one user per window, over every route that takes an access
 * token. Far above what the apps send (a busy editor makes a few a second
 * at most), so only a script that floods a service runs into it.
 */
export const USER_REQUESTS_PER_WINDOW = 300;

/**
 * Counts the requests of each user in a fixed window. Counters live in memory,
 * one set per process: enough for a single instance of a service. A rolling
 * deploy runs two for a few seconds, which can let a user through twice the
 * limit then.
 */
export class UserRateLimiter {
  private windowStart = 0;
  private counts = new Map<string, number>();

  constructor(
    private readonly limit = USER_REQUESTS_PER_WINDOW,
    private readonly windowMs = USER_RATE_LIMIT_WINDOW_MS,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * Counts one request of the user. Returns 0 if it is allowed, otherwise the
   * seconds until the window ends.
   */
  take(userId: string): number {
    const now = this.now();
    if (now - this.windowStart >= this.windowMs) {
      // One window for everyone: the map is dropped whole, so it never holds
      // more users than were active within one window.
      this.windowStart = now;
      this.counts = new Map();
    }
    const count = (this.counts.get(userId) ?? 0) + 1;
    this.counts.set(userId, count);
    if (count <= this.limit) return 0;
    return Math.ceil((this.windowStart + this.windowMs - now) / 1000);
  }
}
