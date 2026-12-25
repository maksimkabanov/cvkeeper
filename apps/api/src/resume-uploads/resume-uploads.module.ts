import { Module } from '@nestjs/common';
import { CompaniesModule } from '../companies/companies.module';
import { EntitlementsModule } from '../entitlements/entitlements.module';
import { ProfileDataModule } from '../profile-data/profile-data.module';
import { ResumeImportModule } from '../resume-import/resume-import.module';
import { UsersModule } from '../users/users.module';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

@Module({
  imports: [
    CompaniesModule,
    EntitlementsModule,
    ProfileDataModule,
    ResumeImportModule,
    UsersModule,
  ],
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class ResumeUploadsModule {}
