import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { ResumesController } from './resumes.controller';
import { ResumesService } from './resumes.service';

@Module({
  imports: [OrganizationsModule],
  controllers: [ResumesController],
  providers: [ResumesService],
})
export class ResumesModule {}
