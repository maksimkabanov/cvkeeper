import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';

import { CompanyAccountsDto } from './company-accounts.dto';
import { CompanyAccountsService } from './company-accounts.service';

/** For the owner of a company; everybody else has no accounts to manage. */
@ApiTags('auth')
@UseGuards(CommonJwtAuthGuard)
@Controller('api/auth/company/accounts')
export class CompanyAccountsController {
  constructor(private readonly accounts: CompanyAccountsService) {}

  @Get()
  @ApiOperation({
    summary:
      'The accounts of the employees of the company the user owns, and open invitations',
  })
  @ApiResponse({ status: 200, type: CompanyAccountsDto })
  list(@CurrentUserId() userId: string): Promise<CompanyAccountsDto> {
    return this.accounts.list(userId);
  }

  @Post(':employeeId/deactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Stop the account of an employee',
    description:
      'Signs the person out everywhere and lets nobody sign in. Their profiles stay. Safe to repeat.',
  })
  @ApiResponse({ status: 204, description: 'Stopped' })
  @ApiResponse({ status: 404, description: 'No such account' })
  @ApiResponse({ status: 503, description: 'Not stopped; try again' })
  deactivate(
    @CurrentUserId() userId: string,
    @Param('employeeId') employeeId: string,
  ): Promise<void> {
    return this.accounts.deactivate(userId, employeeId);
  }

  @Delete(':employeeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete the account of an employee, the employee and all profiles',
    description: 'It cannot be undone. The email is free again.',
  })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'No such account' })
  delete(
    @CurrentUserId() userId: string,
    @Param('employeeId') employeeId: string,
  ): Promise<void> {
    return this.accounts.delete(userId, employeeId);
  }
}
