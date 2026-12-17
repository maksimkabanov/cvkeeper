import { Module } from '@nestjs/common';
import { CommonAuthModule } from '@repo/common-auth';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma.module';
import { ProfileDataModule } from './profile-data/profile-data.module';
import { ResumeImportModule } from './resume-import/resume-import.module';
import { ResumesModule } from './resumes/resumes.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    CommonAuthModule,
    PrismaModule,
    UsersModule,
    ProfileDataModule,
    ResumesModule,
    ResumeImportModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
