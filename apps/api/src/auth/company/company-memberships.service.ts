import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  COMPANY_MEMBERSHIPS_AUDIENCE,
  type CompaniesOpen,
  type CompanyMembership,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

import { InternalApiService } from '../internal-api.service';

/**
 * Which accounts belong to a company. Only the api knows it: `Company` here
 * has a row only once the company has accounts of employees.
 */
@Injectable()
export class CompanyMembershipsService {
  private readonly logger = new Logger(CompanyMembershipsService.name);

  constructor(private readonly api: InternalApiService) {}

  /** By the id of the account, without individuals. Rejects without the api. */
  private async ask(
    userIds: string[],
  ): Promise<Map<string, CompanyMembership>> {
    const found = await this.api.ask<CompanyMembership[]>(
      '/internal/company-memberships',
      { userIds },
      { subject: 'admin', audience: COMPANY_MEMBERSHIPS_AUDIENCE },
    );
    return new Map(found.map((membership) => [membership.userId, membership]));
  }

  /**
   * The company of an account, undefined for an individual. 503 when the api
   * does not answer: a guess could give a plan that is of no use.
   */
  async of(userId: string): Promise<CompanyMembership | undefined> {
    try {
      return (await this.ask([userId])).get(userId);
    } catch (error) {
      reportError(error, { operation: 'ask-company-of-account' });
      throw new ServiceUnavailableException('Try again later');
    }
  }

  /**
   * Whether an individual with a plan of a company may make the company. 503
   * when the api does not answer, as above.
   */
  async areOpen(): Promise<boolean> {
    try {
      const { open } = await this.api.ask<CompaniesOpen>(
        '/internal/company-memberships/open',
        {},
        { subject: 'admin', audience: COMPANY_MEMBERSHIPS_AUDIENCE },
      );
      return open;
    } catch (error) {
      reportError(error, { operation: 'ask-whether-companies-are-open' });
      throw new ServiceUnavailableException('Try again later');
    }
  }

  /** Of many accounts, for a list; undefined when the api does not answer. */
  async ofMany(
    userIds: string[],
  ): Promise<Map<string, CompanyMembership> | undefined> {
    if (userIds.length === 0) return new Map();
    try {
      return await this.ask(userIds);
    } catch (error) {
      this.logger.warn(`The api did not name companies: ${String(error)}`);
      reportError(error, { operation: 'ask-companies-of-accounts' });
      return undefined;
    }
  }
}
