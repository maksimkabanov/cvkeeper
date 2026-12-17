import { Module } from '@nestjs/common';
import { UserDataController } from './user-data.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UserDataController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
