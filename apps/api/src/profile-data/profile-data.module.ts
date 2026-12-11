import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { ProfileDataService } from './profile-data.service';
import { ProfileDataController } from './profile-data.controller';

@Module({
  imports: [OrganizationsModule],
  controllers: [ProfileDataController],
  providers: [ProfileDataService],
  exports: [ProfileDataService],
})
export class ProfileDataModule {}
