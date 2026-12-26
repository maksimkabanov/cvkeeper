import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { ProfileDataModule } from '../profile-data/profile-data.module';
import { UsersModule } from '../users/users.module';
import { ProfileDraftsController } from './profile-drafts.controller';
import { ProfileDraftsService } from './profile-drafts.service';

@Module({
  imports: [AccessModule, ProfileDataModule, UsersModule],
  controllers: [ProfileDraftsController],
  providers: [ProfileDraftsService],
})
export class ProfileDraftsModule {}
