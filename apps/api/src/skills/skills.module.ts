import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { EmployeeSkillsController } from './employee-skills.controller';
import { EmployeeSkillsService } from './employee-skills.service';
import { SkillsController } from './skills.controller';
import { SkillsService } from './skills.service';

@Module({
  imports: [UsersModule],
  controllers: [SkillsController, EmployeeSkillsController],
  providers: [SkillsService, EmployeeSkillsService],
})
export class SkillsModule {}
