import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

/** Window of every limit below. */
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
/** Attempts to sign in or check a code, per client IP and route, per window. */
export const CREDENTIAL_ATTEMPTS_PER_WINDOW = 10;
/** Requests that send an email, per client IP and route, per window. */
export const MAIL_REQUESTS_PER_WINDOW = 5;

/**
 * Views of invitations, per client IP and window. Many, as a team opens a link
 * from one address; its code is too long to guess.
 */
export const INVITATION_VIEWS_PER_WINDOW = 120;

/**
 * Set up once for the whole app, as the module is global. Its limit is the
 * strictest one: a route that takes more says so with `@Throttle`. Counters live
 * in memory, one set per process: enough for a single instance.
 */
export const RateLimitModule = ThrottlerModule.forRoot([
  { ttl: RATE_LIMIT_WINDOW_MS, limit: CREDENTIAL_ATTEMPTS_PER_WINDOW },
]);

const tooManyRequests = ApiResponse({
  status: 429,
  description: 'Too many requests from this IP; try again in a minute',
});

/** Slows down password and code guessing on a public route. */
export const CredentialRateLimit = () =>
  applyDecorators(
    UseGuards(ThrottlerGuard),
    Throttle({
      default: {
        ttl: RATE_LIMIT_WINDOW_MS,
        limit: CREDENTIAL_ATTEMPTS_PER_WINDOW,
      },
    }),
    tooManyRequests,
  );

/** Limits a public route that sends an email, so it cannot flood inboxes. */
export const MailRateLimit = () =>
  applyDecorators(
    UseGuards(ThrottlerGuard),
    Throttle({
      default: { ttl: RATE_LIMIT_WINDOW_MS, limit: MAIL_REQUESTS_PER_WINDOW },
    }),
    tooManyRequests,
  );

/** Keeps one address from flooding the page of an invitation. */
export const InvitationRateLimit = () =>
  applyDecorators(
    UseGuards(ThrottlerGuard),
    Throttle({
      default: {
        ttl: RATE_LIMIT_WINDOW_MS,
        limit: INVITATION_VIEWS_PER_WINDOW,
      },
    }),
    tooManyRequests,
  );
