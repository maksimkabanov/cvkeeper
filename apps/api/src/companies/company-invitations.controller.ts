import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { CompanyInvitationGuard, CurrentUserId } from '@repo/common-auth';
import { CompaniesGuard } from './companies.guard';
import { CompanyAccountsService } from './company-accounts.service';
import { InvitedEmployeeQueryDto } from './employees.dto';

/** Called by the auth service only, as `CompanyAccountsController`. */
@ApiExcludeController()
@UseGuards(CompanyInvitationGuard, CompaniesGuard)
@Controller('internal/company-invitation')
export class CompanyInvitationsController {
  constructor(private readonly accounts: CompanyAccountsService) {}

  /** Whom the owner invites, and to which company; 404 for anybody else. */
  @Post()
  @HttpCode(HttpStatus.OK)
  invited(
    @CurrentUserId() ownerId: string,
    @Body() { employeeId }: InvitedEmployeeQueryDto,
  ) {
    return this.accounts.invited(ownerId, employeeId);
  }
}
