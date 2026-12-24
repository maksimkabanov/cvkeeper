import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AnonymousResumesController } from './anonymous-resumes.controller';
import { AnonymousResumesService } from './anonymous-resumes.service';

@Module({
  imports: [UsersModule],
  controllers: [AnonymousResumesController],
  providers: [AnonymousResumesService],
})
export class AnonymousResumesModule {}
