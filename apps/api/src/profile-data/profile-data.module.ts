import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { UsersModule } from '../users/users.module';
import { ProfileDataService } from './profile-data.service';
import { ProfileDataController } from './profile-data.controller';
import { ChosenProfilesService } from './chosen-profiles.service';
import { CompanyLookController } from './company-look.controller';
import { CompanyLookService } from './company-look.service';
import { ReplaceTextService } from './replace-text.service';

@Module({
  imports: [AccessModule, EntitlementsModule, PrintsModule, UsersModule],
  controllers: [ProfileDataController, CompanyLookController],
  providers: [
    ProfileDataService,
    ChosenProfilesService,
    CompanyLookService,
    ReplaceTextService,
  ],
  exports: [ProfileDataService],
})
export class ProfileDataModule {}
