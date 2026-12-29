import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SkillGroup {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ isArray: true, type: String })
  formerNames: string[] = [];

  @ApiPropertyOptional({ type: Date })
  removedAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
