import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { OrganizationsModule } from './organizations/organizations.module';
import { PrismaModule } from './prisma.module';
import { ProfileDataModule } from './profile-data/profile-data.module';

@Module({
  imports: [
    CommonAuthModule,
    PrismaModule,
    OrganizationsModule,
    ProfileDataModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
