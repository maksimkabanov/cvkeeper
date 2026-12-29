import { ApiProperty } from '@nestjs/swagger';

export class SkillInGroup {
  @ApiProperty({ type: String })
  groupId: string;

  @ApiProperty({ type: String })
  skillId: string;

  @ApiProperty({ type: Number })
  position: number;
}
