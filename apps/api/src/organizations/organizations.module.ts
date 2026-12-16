import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { UserDataController } from './user-data.controller';
import { OrganizationsService } from './organizations.service';
import { OrgMemberGuard } from './org-member.guard';

@Module({
  controllers: [OrganizationsController, UserDataController],
  providers: [OrganizationsService, OrgMemberGuard],
  exports: [OrganizationsService, OrgMemberGuard],
})
export class OrganizationsModule {}
