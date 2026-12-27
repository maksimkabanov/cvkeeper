import { Throttle } from '@nestjs/throttler';

/**
 * Requests for shared resumes one address may send in a minute. A reader who
 * waits for a turn sends about five, and a whole office may be behind one
 * address. The renderer is protected by `PageQueue`, not by this limit. Counted
 * in memory, by process.
 */
export const PAGES_PER_MINUTE = 300;

/** Lets readers through more often than the default of the app, see `RateLimitModule`. */
export const PagesRateLimit = () =>
  Throttle({ default: { ttl: 60_000, limit: PAGES_PER_MINUTE } });
