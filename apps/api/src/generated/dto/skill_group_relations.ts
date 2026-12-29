import { User } from './user';
import { SkillInGroup } from './skill_in_group';
import { ApiProperty } from '@nestjs/swagger';

export class SkillGroupRelations {
  @ApiProperty({ type: () => User })
  user: User;

  @ApiProperty({ isArray: true, type: () => SkillInGroup })
  skills: SkillInGroup[];
}
