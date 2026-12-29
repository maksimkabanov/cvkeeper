import { User } from './user';
import { SkillInGroup } from './skill_in_group';
import { ApiProperty } from '@nestjs/swagger';

export class PersonSkillRelations {
  @ApiProperty({ type: () => User })
  user: User;

  @ApiProperty({ isArray: true, type: () => SkillInGroup })
  groups: SkillInGroup[];
}
