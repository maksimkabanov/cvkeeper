import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import {
  COMPANY_ACCOUNT_AUDIENCE,
  COMPANY_INVITATION_AUDIENCE,
  type CompanyAccountClaims,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { ApiAnswerError, InternalApiService } from '../internal-api.service';

/** What `api` says of an employee to the owner of the company. */
type Invited = {
  organizationId: string;
  companyName: string;
  fullName: string;
  /** Whether `api` has an account of the employee. */
  connected: boolean;
};

/** Asks `api` about an employee; 404 unless the user owns their company. */
export async function askInvited(
  api: InternalApiService,
  ownerId: string,
  employeeId: string,
): Promise<Invited> {
  try {
    return await api.ask<Invited>(
      '/internal/company-invitation',
      { employeeId },
      { subject: ownerId, audience: COMPANY_INVITATION_AUDIENCE },
    );
  } catch (error) {
    if (error instanceof ApiAnswerError && error.status === 404) {
      throw new NotFoundException('No such employee in a company of yours');
    }
    reportError(error, { operation: 'ask-invited-employee' });
    throw new ServiceUnavailableException('Try again later');
  }
}

/** Has `api` refuse what the account may still do with an access token. */
export const stopInApi = (
  api: InternalApiService,
  userId: string,
  claims: CompanyAccountClaims,
): Promise<void> =>
  api.delete(
    '/internal/company-account',
    { subject: userId, audience: COMPANY_ACCOUNT_AUDIENCE },
    claims,
  );
