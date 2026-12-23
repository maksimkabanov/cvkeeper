import { Module } from '@nestjs/common';
import { SharingBlockController } from './sharing-block.controller';
import { UserDataController } from './user-data.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UserDataController, SharingBlockController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
