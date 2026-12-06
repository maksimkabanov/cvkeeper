import { Module } from '@nestjs/common';
import { ProfileDataService } from './profile-data.service';
import { ProfileDataController } from './profile-data.controller';
import { PrismaService } from '../prisma.service';

@Module({
  controllers: [ProfileDataController],
  providers: [ProfileDataService, PrismaService],
  exports: [ProfileDataService],
})
export class ProfileDataModule {}
