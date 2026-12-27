import {
  ForbiddenException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';

import type { Account } from '../../generated/client';
import { CompanyAccountRefusedDto } from './company-accounts.dto';

/**
 * Refuses (403) what only the company may do with an account it made: it chose
 * the email and decides when the account goes.
 */
export function assertOwnAccount({ companyId }: Pick<Account, 'companyId'>) {
  if (!companyId) return;
  const body: CompanyAccountRefusedDto = {
    statusCode: HttpStatus.FORBIDDEN,
    message: 'The account belongs to a company: ask it to change this',
    code: 'COMPANY_ACCOUNT',
  };
  throw new ForbiddenException(body);
}

/**
 * No session starts or goes on in an account its company has stopped, and an
 * access token that is still valid changes nothing in it.
 */
export function assertNotDeactivated({
  deactivatedAt,
}: Pick<Account, 'deactivatedAt'>) {
  if (deactivatedAt) {
    throw new UnauthorizedException('The account is deactivated');
  }
}

/**
 * Of a transaction that changes accounts of a company: a longer change of its
 * profiles, or the deletion of another account, may hold the company.
 */
export const COMPANY_WAIT = { maxWait: 15_000, timeout: 30_000 };

/** Which invitations can still be accepted, for the `where` of a query. */
export const openInvitation = () => ({
  acceptedAt: null,
  revokedAt: null,
  expiresAt: { gt: new Date() },
});

/**
 * Empties an invitation that nobody can accept any more. The row stays until
 * the cleanup, as the daily limits count it.
 */
export const forgottenInvitation = () => ({
  companyName: '',
  name: '',
  email: '',
  revokedAt: new Date(),
});
