import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { SkillsController } from './skills.controller';
import { SkillsService } from './skills.service';

@Module({
  imports: [UsersModule],
  controllers: [SkillsController],
  providers: [SkillsService],
})
export class SkillsModule {}
