import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { ProfileDataService } from './profile-data.service';
import { ProfileDataController } from './profile-data.controller';
import { ReplaceTextService } from './replace-text.service';

@Module({
  imports: [OrganizationsModule],
  controllers: [ProfileDataController],
  providers: [ProfileDataService, ReplaceTextService],
  exports: [ProfileDataService],
})
export class ProfileDataModule {}
