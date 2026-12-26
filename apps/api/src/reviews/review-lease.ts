import { ConflictException, HttpStatus } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsVersion } from '../profile-data/dto/is-version';

/**
 * How long a manager holds what an employee has sent without saying again that
 * they still read it: a page that is closed or forgotten lets go by itself.
 */
export const REVIEW_LEASE_MS = 5 * 60 * 1000;

/** What a manager reads now stays as it is until they decide or let go. */
type Held = { reviewedUntil: Date | null };

export const isHeld = ({ reviewedUntil }: Held): boolean =>
  reviewedUntil !== null && reviewedUntil > new Date();

/** For an answer: the end of a hold that is over says nothing. */
export const heldUntil = (held: Held): Date | null =>
  isHeld(held) ? held.reviewedUntil : null;

/** Refuses (409) a change by the employee while a manager reads it. */
export function assertNotHeld(held: Held): void {
  if (!isHeld(held)) return;
  throw new ConflictException({
    statusCode: HttpStatus.CONFLICT,
    message: 'A manager is reviewing it now',
    code: 'UNDER_REVIEW',
  });
}

/**
 * Of several managers who read at once none is named: the one who leaves first
 * must not let go for the others, so it ends with a decision or by itself.
 */
export const newLease = (
  current: Held & { reviewedById: string | null },
  userId: string,
) => ({
  reviewedById:
    isHeld(current) && current.reviewedById !== userId ? null : userId,
  reviewedUntil: new Date(Date.now() + REVIEW_LEASE_MS),
});

export const NO_LEASE = { reviewedById: null, reviewedUntil: null };

export class StartReviewDto {
  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description: '`updatedAt` of the text on the screen. Changed since: 409',
  })
  @IsVersion()
  updatedAt: string;
}

export class ReviewLeaseDto {
  @ApiProperty({
    type: 'string',
    format: 'date-time',
    description:
      'Until then the employee cannot change it. Ask again before, while it is read',
  })
  reviewedUntil: Date;
}
