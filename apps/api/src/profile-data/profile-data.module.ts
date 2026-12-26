import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { PrintsModule } from '../prints/prints.module';
import { UsersModule } from '../users/users.module';
import { ProfileDataService } from './profile-data.service';
import { ProfileDataController } from './profile-data.controller';
import { ReplaceTextService } from './replace-text.service';

@Module({
  imports: [AccessModule, EntitlementsModule, PrintsModule, UsersModule],
  controllers: [ProfileDataController],
  providers: [ProfileDataService, ReplaceTextService],
  exports: [ProfileDataService],
})
export class ProfileDataModule {}
