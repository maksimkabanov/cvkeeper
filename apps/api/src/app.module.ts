import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProfileDataModule } from './profile-data/profile-data.module';

@Module({
  imports: [CommonAuthModule, ProfileDataModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
