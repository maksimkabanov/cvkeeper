import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import {
  CompanyAccountGuard,
  type CompanyAccountOrder,
  CurrentUser,
} from '@repo/common-auth';
import { CompaniesGuard } from './companies.guard';
import { CompanyAccountsService } from './company-accounts.service';

/**
 * Called by the auth service only, which makes the accounts. The path is outside
 * `/api`, so the gateway never routes to it, and it takes only the auth
 * service's own token, which names the account, the company and the employee.
 */
@ApiExcludeController()
@UseGuards(CompanyAccountGuard)
@Controller('internal/company-account')
export class CompanyAccountsController {
  constructor(private readonly accounts: CompanyAccountsService) {}

  /** Gives the account to the employee, or lets a stopped one in again. */
  @Put()
  @UseGuards(CompaniesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  open(@CurrentUser() order: CompanyAccountOrder): Promise<void> {
    return this.accounts.open(order);
  }

  /** Stops the account at once, whatever access token it still has. */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  stop(@CurrentUser() order: CompanyAccountOrder): Promise<void> {
    return this.accounts.stop(order);
  }
}
