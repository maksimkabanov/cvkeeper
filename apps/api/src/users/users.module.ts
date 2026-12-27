import { Module } from '@nestjs/common';
import { SharingBlockController } from './sharing-block.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [SharingBlockController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
