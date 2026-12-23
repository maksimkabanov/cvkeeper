import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { AppController } from './app.controller';
import { ClientErrorsModule } from './client-errors/client-errors.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma.module';
import { PreferencesModule } from './preferences/preferences.module';
import { PrintsModule } from './prints/prints.module';
import { ProfileDataModule } from './profile-data/profile-data.module';
import { ResumeImportModule } from './resume-import/resume-import.module';
import { ResumeLinksModule } from './resume-links/resume-links.module';
import { ResumesModule } from './resumes/resumes.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    CommonAuthModule,
    PrismaModule,
    UsersModule,
    ProfileDataModule,
    ResumesModule,
    ResumeLinksModule,
    ResumeImportModule,
    PrintsModule,
    PreferencesModule,
    ClientErrorsModule,
  ],
  controllers: [AppController, HealthController],
})
export class AppModule {}
