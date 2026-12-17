import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileData {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  title: string;

  @ApiProperty({ type: String })
  project: string;

  @ApiProperty({ type: Object })
  content: object;

  @ApiPropertyOptional({ type: String })
  orgId?: string;

  @ApiProperty({ type: String })
  createdById: string;

  @ApiProperty({ type: Date })
  createdAt: Date;

  @ApiProperty({ type: Date })
  updatedAt: Date;
}
