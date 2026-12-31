import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class Photo {
  @ApiProperty({ type: String })
  id: string;

  @ApiPropertyOptional({ type: String })
  userId?: string;

  @ApiPropertyOptional({ type: String })
  organizationId?: string;

  @ApiProperty({ type: String })
  sha256: string;

  @ApiProperty({ type: String })
  type: string;

  @ApiProperty({ type: Buffer })
  data: Buffer;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  usedAt: Date;
}
