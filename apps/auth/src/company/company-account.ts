import {
  ForbiddenException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';

import type { User } from '../generated/client';
import { CompanyAccountRefusedDto } from './company-accounts.dto';

/**
 * Refuses (403) what only the company may do with an account it made: it chose
 * the email and decides when the account goes.
 */
export function assertOwnAccount({ companyId }: Pick<User, 'companyId'>) {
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
}: Pick<User, 'deactivatedAt'>) {
  if (deactivatedAt) {
    throw new UnauthorizedException('The account is deactivated');
  }
}
