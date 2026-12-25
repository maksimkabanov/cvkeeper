import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { CompanyAccountsController } from './company-accounts.controller';
import { CompanyInvitationsController } from './company-invitations.controller';
import { CompanyMembershipsController } from './company-memberships.controller';
import { CompanyAccountsService } from './company-accounts.service';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';

@Module({
  imports: [UsersModule, EntitlementsModule],
  controllers: [
    CompaniesController,
    EmployeesController,
    CompanyAccountsController,
    CompanyInvitationsController,
    CompanyMembershipsController,
  ],
  providers: [CompaniesService, EmployeesService, CompanyAccountsService],
  exports: [EmployeesService],
})
export class CompaniesModule {}
