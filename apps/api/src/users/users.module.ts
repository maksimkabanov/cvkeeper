import { Module } from '@nestjs/common';
import { LegacyOrgsController } from './legacy-orgs.controller';
import { UserDataController } from './user-data.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UserDataController, LegacyOrgsController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
