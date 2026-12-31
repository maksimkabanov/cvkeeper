import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { AnonymousResumesModule } from './anonymous-resumes/anonymous-resumes.module';
import { AppController } from './app.controller';
import { AuthModule, RateLimitModule } from './auth';
import { ClientErrorsModule } from './client-errors/client-errors.module';
import { DiskSpaceWatch } from './health/disk-space';
import { CompaniesModule } from './companies/companies.module';
import { ExperienceModule } from './experience/experience.module';
import { HealthController } from './health/health.controller';
import { MyDataModule } from './my-data/my-data.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OffersModule } from './offers/offers.module';
import { PeopleModule } from './people/people.module';
import { PrismaModule } from './prisma.module';
import { PhotosModule } from './photos/photos.module';
import { PreferencesModule } from './preferences/preferences.module';
import { PrintsModule } from './prints/prints.module';
import { ProductStepsModule } from './product-steps/product-steps.module';
import { ProfileDraftsModule } from './profile-drafts/profile-drafts.module';
import { ProfileDataModule } from './profile-data/profile-data.module';
import { ResumeImportModule } from './resume-import/resume-import.module';
import { ResumeLinksModule } from './resume-links/resume-links.module';
import { ResumeUploadsModule } from './resume-uploads/resume-uploads.module';
import { RevisionsModule } from './revisions/revisions.module';
import { SiteCountsModule } from './site-counts/site-counts.module';
import { SkillsModule } from './skills/skills.module';
import { VacanciesModule } from './vacancies/vacancies.module';
import { TailoringModule } from './tailoring/tailoring.module';
import { WaitingResultsModule } from './waiting-results/waiting-results.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    CommonAuthModule,
    RateLimitModule,
    PrismaModule,
    UsersModule,
    PhotosModule,
    ProfileDataModule,
    CompaniesModule,
    PeopleModule,
    AnonymousResumesModule,
    ResumeLinksModule,
    OffersModule,
    RevisionsModule,
    ProfileDraftsModule,
    NotificationsModule,
    ResumeImportModule,
    ResumeUploadsModule,
    PrintsModule,
    TailoringModule,
    WaitingResultsModule,
    PreferencesModule,
    SkillsModule,
    ExperienceModule,
    VacanciesModule,
    MyDataModule,
    ClientErrorsModule,
    SiteCountsModule,
    ProductStepsModule,
    AuthModule,
  ],
  controllers: [AppController, HealthController],
  providers: [DiskSpaceWatch],
})
export class AppModule {}
