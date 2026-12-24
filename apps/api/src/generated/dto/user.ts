import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class User {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiPropertyOptional({ type: Date })
  deletedAt?: Date;

  @ApiPropertyOptional({ type: Date })
  sharingBlockedAt?: Date;

  @ApiPropertyOptional({ type: String })
  organizationId?: string;

  @ApiPropertyOptional({ type: Date })
  deactivatedAt?: Date;
}
