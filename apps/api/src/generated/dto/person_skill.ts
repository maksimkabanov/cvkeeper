import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PersonSkill {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  userId: string;

  @ApiProperty({ type: String })
  key: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiPropertyOptional({ type: Number })
  level?: number;

  @ApiPropertyOptional({ type: Date })
  removedAt?: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;
}
