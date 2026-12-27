import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';

@Module({
  imports: [UsersModule, EntitlementsModule],
  controllers: [CompaniesController, EmployeesController],
  providers: [CompaniesService, EmployeesService],
  exports: [EmployeesService],
})
export class CompaniesModule {}
