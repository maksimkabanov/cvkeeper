import { SkillGroup } from './skill_group';
import { PersonSkill } from './person_skill';
import { ApiProperty } from '@nestjs/swagger';

export class SkillInGroupRelations {
  @ApiProperty({ type: () => SkillGroup })
  group: SkillGroup;

  @ApiProperty({ type: () => PersonSkill })
  skill: PersonSkill;
}
